# SPDX-License-Identifier: AGPL-3.0-or-later
"""
API views for event management.
"""

import logging
import os
import re
from collections.abc import Sequence
from typing import Any
from uuid import UUID

from django.core.exceptions import ValidationError
from django.db.models import Case, IntegerField, Q, QuerySet, Value, When
from django.db.utils import IntegrityError, OperationalError
from django.http import HttpResponse
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from icalendar import Calendar
from icalendar import Event as ICalEvent
from rest_framework import status, viewsets
from rest_framework.generics import GenericAPIView
from rest_framework.permissions import (
    AllowAny,
    IsAuthenticated,
    IsAuthenticatedOrReadOnly,
)
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from authentication.models import UserModel
from communities.organizations.models import Organization
from core.paginator import CustomPagination
from core.permissions import IsAdminStaffCreatorOrReadOnly
from events.filters import EventFilters
from events.models import (
    Event,
    EventFaq,
    EventFlag,
    EventResource,
    EventSocialLink,
    EventSupportFromOrg,
    EventSupportFromUser,
    EventText,
)
from events.serializers import (
    EventFaqSerializer,
    EventFlagSerializers,
    EventPOSTSerializer,
    EventPUTSerializer,
    EventResourceSerializer,
    EventSerializer,
    EventSocialLinkSerializer,
    EventSupportFromOrgSerializer,
    EventSupportFromUserSerializer,
    EventTextSerializer,
)

logger = logging.getLogger("django")

# MARK: API


class EventAPIView(GenericAPIView[Event]):
    queryset = Event.objects.all()
    serializer_class = EventSerializer
    pagination_class = CustomPagination
    filterset_class = EventFilters
    filter_backends = [DjangoFilterBackend]
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self) -> QuerySet[Event]:
        queryset = super().get_queryset().order_by("id")

        # E2E: only in development or CI — put activist_0's events last so
        # member permission tests (open first event, assert no add/edit) are deterministic.
        apply_e2e_ordering = (
            os.environ.get("ENVIRONMENT") == "development"
            or os.environ.get("CI") == "true"
        )
        e2e_member = (
            UserModel.objects.filter(username="activist_0").first()
            if apply_e2e_ordering
            else None
        )
        if e2e_member is not None:
            queryset = queryset.annotate(
                _e2e_last=Case(
                    When(created_by=e2e_member, then=Value(1)),
                    default=Value(0),
                    output_field=IntegerField(),
                )
            ).order_by("_e2e_last", "id")

        if os.environ.get("ENVIRONMENT") != "development":
            return queryset

        dev_sync_match = Q(name__iexact="activist dev sync")
        qs = queryset.annotate(
            _priority=Case(
                When(dev_sync_match, then=Value(0)),
                default=Value(1),
                output_field=IntegerField(),
            )
        )
        if e2e_member is not None:
            return qs.order_by("_e2e_last", "_priority", "id")  # type: ignore

        return qs.order_by("_priority", "id")

    def get_permissions(self) -> Sequence[Any]:
        if self.request.method == "POST":
            return [IsAuthenticated()]
        return [IsAuthenticatedOrReadOnly()]

    def get_serializer_class(self) -> type[EventPOSTSerializer | EventSerializer]:
        if self.request.method == "POST":
            return EventPOSTSerializer

        return EventSerializer

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name="topics",
                type=OpenApiTypes.STR,
                many=True,
                description="Filter by topic type (e.g. from Topic.model type).",
            ),
        ],
        responses={200: EventSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        # Use get_serializer so the request is passed in the serializer context,
        # which is needed for request dependent fields like is_supported_by_user.
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @extend_schema(
        request=EventPOSTSerializer,
        responses={
            201: EventPOSTSerializer,
            400: OpenApiResponse(response={"detail": "Failed to create event."}),
        },
    )
    def post(self, request: Request) -> Response:
        serializer_class = self.get_serializer_class()
        serializer = serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)

        validated_data = serializer.validated_data
        validated_data["created_by"] = request.user

        try:
            event = serializer.save()
            logger.info(f"Event created by user {request.user.id}")

        except ValidationError as e:
            logger.exception(
                f"Validation failed for event creation by user {request.user.id}: {e}"
            )
            return Response(
                {"detail": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )

        response_serializer = EventSerializer(event)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


# MARK: Detail API


class EventDetailAPIView(APIView):
    queryset = Event.objects.all()
    serializer_class = EventSerializer

    def get_permissions(self) -> Sequence[Any]:
        """
        Return permissions based on the HTTP method.

        Returns
        -------
        Sequence[Any]
            AllowAny for GET requests, IsAuthenticated for PUT and DELETE.
        """
        if self.request.method in ("PUT", "DELETE"):
            return [IsAuthenticated()]
        return [AllowAny()]

    @extend_schema(
        responses={
            200: EventSerializer,
            400: OpenApiResponse(response={"detail": "Event ID is required."}),
            404: OpenApiResponse(response={"detail": "Event Not Found."}),
        }
    )
    def get(self, request: Request, id: UUID | None = None) -> Response:
        if id is None:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = self.queryset.get(id=id)
            serializer = self.serializer_class(event, context={"request": request})
            return Response(serializer.data, status=status.HTTP_200_OK)

        except Event.DoesNotExist as e:
            logger.exception(f"Event with id {id} does not exist for get: {e}")
            return Response(
                {"detail": "Event Not Found."},
                status=status.HTTP_404_NOT_FOUND,
            )

    @extend_schema(
        request=EventPUTSerializer,
        responses={
            200: EventSerializer,
            400: OpenApiResponse(response={"detail": "Event ID is required."}),
            403: OpenApiResponse(response={"detail": "User not authorized."}),
            404: OpenApiResponse(response={"detail": "Event Not Found."}),
        },
    )
    def put(self, request: Request, id: UUID | None = None) -> Response:
        if id is None:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = self.queryset.get(id=id)

        except Event.DoesNotExist as e:
            logger.exception(f"Event with id {id} does not exist for update: {e}")
            return Response(
                {"detail": "Event Not Found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if request.user != event.created_by and not request.user.is_staff:
            return Response(
                {"detail": "User not authorized."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = EventPUTSerializer(
            event, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        updated_event = serializer.save()

        response_serializer = self.serializer_class(
            updated_event, context={"request": request}
        )

        return Response(response_serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        responses={
            204: OpenApiResponse(response={"message": "Event deleted successfully."}),
            400: OpenApiResponse(response={"detail": "Event ID is required."}),
            403: OpenApiResponse(response={"detail": "User not authorized."}),
            404: OpenApiResponse(response={"detail": "Event Not Found."}),
        }
    )
    def delete(self, request: Request, id: UUID | None = None) -> Response:
        if id is None:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = self.queryset.get(id=id)

        except Event.DoesNotExist as e:
            logger.exception(f"Event with id {id} does not exist for delete: {e}")
            return Response(
                {"detail": "Event Not Found."}, status=status.HTTP_404_NOT_FOUND
            )

        if request.user != event.created_by and not request.user.is_staff:
            return Response(
                {"detail": "User not authorized."},
                status=status.HTTP_403_FORBIDDEN,
            )

        event.delete()
        return Response(
            {"message": "Event deleted successfully."},
            status=status.HTTP_204_NO_CONTENT,
        )


# MARK: Flag


class EventFlagAPIView(GenericAPIView[EventFlag]):
    queryset = EventFlag.objects.all()
    serializer_class = EventFlagSerializers
    permission_classes = [IsAuthenticated]

    @extend_schema(responses={200: EventFlagSerializers(many=True)})
    def get(self, request: Request) -> Response:
        queryset = self.filter_queryset(self.get_queryset())
        page = self.paginate_queryset(queryset)

        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        responses={
            201: EventFlagSerializers,
            400: OpenApiResponse(response={"detail": "Failed to create flag."}),
        }
    )
    def post(self, request: Request) -> Response:
        serializer_class = self.get_serializer_class()
        serializer = serializer_class(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            serializer.save(created_by=request.user)
            logger.info(f"Event flag created by user {request.user.id}")

        except (IntegrityError, OperationalError) as e:
            logger.exception(
                f"Failed to create event flag for user {request.user.id}: {e}"
            )
            return Response(
                {"detail": "Failed to create flag."}, status=status.HTTP_400_BAD_REQUEST
            )

        return Response(serializer.data, status=status.HTTP_201_CREATED)


# MARK: Flag Detail


class EventFlagDetailAPIView(GenericAPIView[EventFlag]):
    queryset = EventFlag.objects.all()
    serializer_class = EventFlagSerializers
    permission_classes = [IsAdminStaffCreatorOrReadOnly]

    @extend_schema(
        responses={
            200: EventFlagSerializers,
            404: OpenApiResponse(
                response={"detail": "Failed to retrieve the event flag."}
            ),
        }
    )
    def get(self, request: Request, id: UUID | str) -> Response:
        try:
            flag = EventFlag.objects.get(id=id)

        except EventFlag.DoesNotExist as e:
            logger.exception(f"EventFlag with id {id} does not exist for get: {e}")
            return Response(
                {"detail": "Failed to retrieve the flag."},
                status=status.HTTP_404_NOT_FOUND,
            )

        self.check_object_permissions(request, flag)

        serializer = EventFlagSerializers(flag)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        responses={
            204: OpenApiResponse(response={"message": "Flag deleted successfully."}),
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to delete this flag."
                }
            ),
            403: OpenApiResponse(
                response={"detail": "You are not authorized to delete this flag."}
            ),
            404: OpenApiResponse(response={"detail": "Failed to retrieve flag."}),
        }
    )
    def delete(self, request: Request, id: UUID | str) -> Response:
        try:
            flag = EventFlag.objects.get(id=id)

        except EventFlag.DoesNotExist as e:
            logger.exception(f"EventFlag with id {id} does not exist for delete: {e}")
            return Response(
                {"detail": "Flag not found."}, status=status.HTTP_404_NOT_FOUND
            )

        self.check_object_permissions(request, flag)

        flag.delete()
        return Response(
            {"message": "Flag deleted successfully."}, status=status.HTTP_204_NO_CONTENT
        )


# MARK: Support View


class EventSupportFromOrgAPIView(GenericAPIView[EventSupportFromOrg]):
    """
    List event support from organization relationships.

    Attn: As of now we haven't implemented the ability for users to give support via orgs that they're admins of.

    Notes
    -----
    Registered on both "event_support_orgs" and "event_support_orgs/<uuid:id>".
    """

    queryset = EventSupportFromOrg.objects.all()
    serializer_class = EventSupportFromOrgSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @extend_schema(
        responses={
            200: EventSupportFromOrgSerializer(many=True),
            404: OpenApiResponse(
                response={"detail": "Support for event from organizations not found."}
            ),
        },
    )
    def get(self, request: Request, pk: UUID | None = None) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if pk is None:
            return Response(
                {"detail": "Supporting organization id has not been provided."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            # Note: For later, filter based on organizations that the user is an admin of.
            support = EventSupportFromOrg.objects.filter(org_supporter__id=pk)

        except EventSupportFromOrg.DoesNotExist:
            return Response(
                {"detail": "Support for event from organizations not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            EventSupportFromOrgSerializer(support, many=True).data,
            status=status.HTTP_200_OK,
        )


class EventSupportFromUserAPIView(GenericAPIView[EventSupportFromUser]):
    """
    List event support from user relationships.

    Notes
    -----
    Registered on both "event_support_users" and "event_support_users/<uuid:id>".
    """

    queryset = EventSupportFromUser.objects.all()
    serializer_class = EventSupportFromUserSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @extend_schema(
        responses={
            200: EventSupportFromUserSerializer(many=True),
            404: OpenApiResponse(
                response={"detail": "Support for event from users not found."}
            ),
        },
    )
    def get(self, request: Request) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            support = EventSupportFromUser.objects.filter(
                user_supporter__id=request.user.id
            )

        except EventSupportFromUser.DoesNotExist:
            return Response(
                {"detail": "Support for event from users not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        return Response(
            EventSupportFromUserSerializer(support, many=True).data,
            status=status.HTTP_200_OK,
        )


# MARK: Support Detail View


class EventSupportFromOrgDetailAPIView(GenericAPIView[EventSupportFromOrg]):
    """
    API view for creating and deleting a specific support of an event from an organization.
    Only an admin user of the given organization or staff can create or delete the support.

    Attn: As of now we haven't implemented the ability for users to give support via orgs that they're admins of.
    """

    queryset = EventSupportFromOrg.objects.all()
    serializer_class = EventSupportFromOrgSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @extend_schema(
        responses={
            201: EventSupportFromOrgSerializer,
            400: OpenApiResponse(response={"detail": "Failed to create support."}),
        },
        request=None,
    )
    def post(
        self,
        request: Request,
        id: UUID | None = None,
        supporting_org_id: UUID | None = None,
    ) -> Response:
        if id is None:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if supporting_org_id is None:
            return Response(
                {"detail": "Org ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            if not Event.objects.filter(id=id).exists():
                return Response(
                    {"detail": "Event not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if not Organization.objects.filter(id=supporting_org_id).exists():
                return Response(
                    {"detail": "Organization not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            event = Event.objects.get(id=id)
            org = Organization.objects.get(id=supporting_org_id)
            support = EventSupportFromOrg.objects.create(
                event=event,
                org_supporter=org,
            )
            logger.info(f"EventSupport created by organization {supporting_org_id}")

        except (IntegrityError, OperationalError) as e:
            logger.exception(
                f"Failed to create event support from organization {supporting_org_id}: {e}"
            )
            return Response(
                {"detail": "Failed to create event support from organization."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            self.get_serializer(support).data, status=status.HTTP_201_CREATED
        )

    @extend_schema(
        responses={
            204: OpenApiResponse(response={"message": "Support deleted successfully."}),
            400: OpenApiResponse(response={"detail": "Support ID is required."}),
            403: OpenApiResponse(
                response={"detail": "You are not authorized to delete this support."}
            ),
            404: OpenApiResponse(response={"detail": "Support not found."}),
        },
        request=None,
    )
    def delete(
        self, request: Request, id: UUID | None = None, org_id: UUID | None = None
    ) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if id is None:
            return Response(
                {"detail": "Event ID is required to delete support."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if org_id is None:
            return Response(
                {"detail": "Supporting organization ID is required to delete support."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            support = EventSupportFromOrg.objects.get(
                event__id=id, org_supporter__id=org_id
            )

        except EventSupportFromOrg.DoesNotExist as e:
            logger.exception(
                f"EventSupport for event id {id} from organization id {org_id} does not exist for the delete action: {e}"
            )
            return Response(
                {
                    "detail": "EventSupport for event from organization does not exist for the delete action."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Attn: We need to check that the user is an admin of the organization here.
        if not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to delete this support."},
                status=status.HTTP_403_FORBIDDEN,
            )

        support.delete()
        logger.info(f"EventSupport for event id {id} deleted.")
        return Response(
            {"message": "Support deleted successfully."},
            status=status.HTTP_204_NO_CONTENT,
        )


class EventSupportFromUserDetailAPIView(GenericAPIView[EventSupportFromUser]):
    """
    API view for creating and deleting a specific support of an event from a user.
    Only the supporting user or staff can create or delete the support.
    """

    queryset = EventSupportFromUser.objects.all()
    serializer_class = EventSupportFromUserSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    @extend_schema(
        responses={
            201: EventSupportFromUserSerializer,
            400: OpenApiResponse(response={"detail": "Failed to create support."}),
        },
        request=None,
    )
    def post(self, request: Request, id: UUID | None = None) -> Response:
        if id is None:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            if not Event.objects.filter(id=id).exists():
                return Response(
                    {"detail": "Event not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            event = Event.objects.get(id=id)
            support = EventSupportFromUser.objects.create(
                event=event, user_supporter=request.user
            )
            logger.info(f"EventSupport created by user {request.user.id}")

        except (IntegrityError, OperationalError) as e:
            logger.exception(
                f"Failed to create event support from user {request.user.id}: {e}"
            )
            return Response(
                {"detail": "Failed to create event support from user."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            self.get_serializer(support).data, status=status.HTTP_201_CREATED
        )

    @extend_schema(
        responses={
            204: OpenApiResponse(response={"message": "Support deleted successfully."}),
            400: OpenApiResponse(response={"detail": "Support ID is required."}),
            403: OpenApiResponse(
                response={"detail": "You are not authorized to delete this support."}
            ),
            404: OpenApiResponse(response={"detail": "Support not found."}),
        },
        request=None,
    )
    def delete(self, request: Request, id: UUID | None = None) -> Response:
        if not request.user.is_authenticated:
            return Response(
                {"detail": "Authentication credentials were not provided."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if id is None:
            return Response(
                {"detail": "Event ID is required to delete support."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            support = EventSupportFromUser.objects.get(
                event__id=id, user_supporter=request.user
            )

        except EventSupportFromUser.DoesNotExist as e:
            logger.exception(
                f"EventSupport for event id {id} from user id {request.user.id} does not exist for the delete action: {e}"
            )
            return Response(
                {
                    "detail": "EventSupport for event from user does not exist for the delete action."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if support.user_supporter.id != request.user.id and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to delete this support."},
                status=status.HTTP_403_FORBIDDEN,
            )

        support.delete()
        logger.info(f"EventSupport for event id {id} deleted.")
        return Response(
            {"message": "Support deleted successfully."},
            status=status.HTTP_204_NO_CONTENT,
        )


# MARK: FAQ


class EventFaqViewSet(viewsets.ModelViewSet[EventFaq]):
    queryset = EventFaq.objects.all()
    serializer_class = EventFaqSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def create(self, request: Request) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        event: Event = serializer.validated_data["event"]

        if request.user != event.created_by and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to create FAQs for this event."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer.save()
        logger.info(f"FAQ created for event {event.id} by user {request.user.id}")

        return Response(
            {"message": "FAQ created successfully."}, status=status.HTTP_201_CREATED
        )

    def update(self, request: Request, pk: UUID | str) -> Response:
        try:
            faq = EventFaq.objects.get(id=pk)

        except EventFaq.DoesNotExist as e:
            logger.exception(f"FAQ with id {pk} does not exist for update: {e}")
            return Response(
                {"detail": "FAQ not found."}, status=status.HTTP_404_NOT_FOUND
            )

        if request.user != faq.event.created_by and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to update this FAQ."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.get_serializer(faq, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {"message": "FAQ updated successfully."}, status=status.HTTP_200_OK
        )

    @extend_schema(
        responses={
            204: OpenApiResponse(response={"message": "FAQ deleted successfully."}),
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to delete the faqs for this event."
                }
            ),
            403: OpenApiResponse(
                response={
                    "detail": "You are not authorized to delete the faqs for this event."
                }
            ),
            404: OpenApiResponse(response={"detail": "FAQ not found."}),
        }
    )
    def destroy(self, request: Request, pk: UUID | str) -> Response:
        try:
            faq = EventFaq.objects.get(id=pk)

        except EventFaq.DoesNotExist as e:
            logger.exception(f"FAQ with id {pk} does not exist for delete: {e}")
            return Response(
                {"detail": "FAQ not found."}, status=status.HTTP_404_NOT_FOUND
            )

        event = faq.event
        if event is not None:
            creator = event.created_by

        else:
            raise ValueError("Event is None.")

        if request.user != creator and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to delete this FAQ."},
                status=status.HTTP_403_FORBIDDEN,
            )

        faq.delete()
        logger.info(f"FAQ {pk} deleted for event {event.id} by user {request.user.id}")

        return Response(
            {"message": "FAQ deleted successfully."}, status=status.HTTP_204_NO_CONTENT
        )


# MARK: Resource


class EventResourceViewSet(viewsets.ModelViewSet[EventResource]):
    queryset = EventResource.objects.all()
    serializer_class = EventResourceSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def create(self, request: Request) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        event: Event = serializer.validated_data["event"]

        if request.user != event.created_by and not request.user.is_staff:
            return Response(
                {
                    "detail": "You are not authorized to create Resources for this event."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer.save(created_by=request.user)
        logger.info(f"Resource created for event {event.id} by user {request.user.id}")

        return Response(
            {"message": "Resource created successfully."},
            status=status.HTTP_201_CREATED,
        )

    def update(self, request: Request, pk: UUID | str) -> Response:
        try:
            resource = EventResource.objects.get(id=pk)

        except EventResource.DoesNotExist as e:
            logger.exception(f"Resource with id {pk} does not exist for update: {e}")
            return Response(
                {"detail": "Resource not found."}, status=status.HTTP_404_NOT_FOUND
            )

        if request.user != resource.event.created_by and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to update this Resource."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.get_serializer(resource, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {"message": "Resource updated successfully."}, status=status.HTTP_200_OK
        )


# MARK: Social Link


class EventSocialLinkViewSet(viewsets.ModelViewSet[EventSocialLink]):
    queryset = EventSocialLink.objects.all()
    serializer_class = EventSocialLinkSerializer
    permission_classes = [IsAuthenticatedOrReadOnly]
    http_method_names = ["post", "put", "delete"]

    @extend_schema(
        responses={
            201: OpenApiResponse(
                response={"message": "Social link created successfully."}
            ),
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to create social links for this event."
                }
            ),
            403: OpenApiResponse(
                response={
                    "detail": "You are not authorized to create social links for this event."
                }
            ),
        }
    )
    def create(self, request: Request) -> Response:
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        event: Event = serializer.validated_data["event"]

        if request.user != event.created_by and not request.user.is_staff:
            return Response(
                {
                    "detail": "You are not authorized to create social links for this event."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer.save()
        logger.info(f"Social link created for event {event.id}")

        return Response(
            {"message": "Social link created successfully."},
            status=status.HTTP_201_CREATED,
        )

    @extend_schema(
        responses={
            200: OpenApiResponse(
                response={"message": "Social link updated successfully."}
            ),
            400: OpenApiResponse(response={"detail": "Invalid request."}),
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to update the social links for this event."
                }
            ),
            403: OpenApiResponse(
                response={
                    "detail": "You are not authorized to update the social links for this event."
                }
            ),
            404: OpenApiResponse(response={"detail": "Social links not found."}),
        }
    )
    def update(self, request: Request, pk: UUID | str) -> Response:
        try:
            social_link = EventSocialLink.objects.get(id=pk)

        except EventSocialLink.DoesNotExist as e:
            logger.exception(f"Social link with id {pk} does not exist for update: {e}")
            return Response(
                {"detail": "Social link not found."}, status=status.HTTP_404_NOT_FOUND
            )

        event = social_link.event
        if event is not None:
            creator = event.created_by

        else:
            raise ValueError("Event is None.")

        if request.user != creator and not request.user.is_staff:
            return Response(
                {
                    "detail": "You are not authorized to update the social links for this event."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.get_serializer(social_link, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save(event=event)

            return Response(
                {"message": "Social link updated successfully."},
                status=status.HTTP_200_OK,
            )

        return Response(
            {"detail": "Invalid request."}, status=status.HTTP_400_BAD_REQUEST
        )

    @extend_schema(
        responses={
            204: OpenApiResponse(
                response={"message": "Social link deleted successfully."}
            ),
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to delete this social links for this event."
                }
            ),
            403: OpenApiResponse(
                response={
                    "detail": "You are not authorized to delete this social links for this event."
                }
            ),
            404: OpenApiResponse(response={"detail": "Social link not found."}),
        }
    )
    def destroy(self, request: Request, pk: UUID | str) -> Response:
        try:
            social_link = EventSocialLink.objects.get(id=pk)

        except EventSocialLink.DoesNotExist as e:
            logger.exception(
                f"Social link with id {pk} does not exist for deletion: {e}"
            )
            return Response(
                {"detail": "Social link not found."}, status=status.HTTP_404_NOT_FOUND
            )

        event = social_link.event
        if event is not None:
            creator = event.created_by

        else:
            raise ValueError("Event is None.")

        if request.user != creator and not request.user.is_staff:
            return Response(
                {"detail": "You are not authorized to delete this social link."},
                status=status.HTTP_403_FORBIDDEN,
            )

        social_link.delete()
        logger.info(
            f"Social link {pk} deleted for event {event.id} by user {request.user.id}"
        )

        return Response(
            {"message": "Social link deleted successfully."},
            status=status.HTTP_204_NO_CONTENT,
        )


# MARK: Text


class EventTextViewSet(GenericAPIView[EventText]):
    queryset = EventText.objects.all()
    serializer_class = EventTextSerializer
    permission_classes = [IsAdminStaffCreatorOrReadOnly]

    @extend_schema(
        responses={
            200: EventTextSerializer,
            401: OpenApiResponse(
                response={
                    "detail": "You lack authentication credentials to update to the texts for this event."
                }
            ),
            403: OpenApiResponse(
                response={
                    "detail": "You are not authorized to update to the texts for this event."
                }
            ),
            404: OpenApiResponse(response={"detail": "Event text not found."}),
        }
    )
    def put(self, request: Request, id: UUID | str) -> Response:
        try:
            event_text = EventText.objects.get(id=id)

        except EventText.DoesNotExist as e:
            logger.exception(f"Event text not found for update with id {id}: {e}")
            return Response(
                {"detail": "Event text not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if (
            request.user != getattr(event_text.event, "created_by", None)
            and not request.user.is_staff
        ):
            return Response(
                {"detail": "You are not authorized to update to this event's text."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.serializer_class(event_text, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(serializer.data, status=status.HTTP_200_OK)


# MARK: Calendar


class EventCalendarAPIView(APIView):
    queryset = Event.objects.all()
    permission_classes = [AllowAny]

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name="event_id",
                type=UUID,
                required=True,
            )
        ],
        responses={
            200: OpenApiResponse(
                description="iCalendar (.ics) file for the requested event.",
            ),
            400: OpenApiResponse(
                description="Event ID is required.",
            ),
            404: OpenApiResponse(
                description="Event not found.",
            ),
        },
    )
    def get(self, request: Request) -> HttpResponse | Response:
        event_id = request.query_params.get("event_id")

        if not event_id:
            return Response(
                {"detail": "Event ID is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            event = self.queryset.get(id=event_id)

        except Event.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        cal = Calendar()
        cal.add("prodid", "-//Activist//EN")
        cal.add("version", "2.0")
        for t in event.times.all():
            cal_event = ICalEvent()
            cal_event.add("summary", event.name)
            cal_event.add("description", event.tagline or "")
            cal_event.add("dtstart", t.start_time)
            cal_event.add("dtend", t.end_time)

            cal_event.add(
                "location",
                (
                    event.online_location_link
                    if event.location_type == "online"
                    else event.physical_location.address_or_name  # type: ignore
                ),
            )
            cal_event.add("uid", t.id)
            cal.add_component(cal_event)

        alphanumeric_name_with_spaces = re.sub(r"[^\w\s]", "", event.name)
        event_file_identifier = alphanumeric_name_with_spaces.replace(" ", "_").lower()

        response = HttpResponse(cal.to_ical(), content_type="text/calendar")
        response["Content-Disposition"] = (
            f"attachment; filename=activist_event_{event_file_identifier}.ics"
        )

        return response
