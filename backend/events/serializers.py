# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Serializers for the events app.
"""

import logging
import zoneinfo
from datetime import datetime, timedelta, timezone
from typing import Any
from uuid import UUID

from django.conf import settings
from django.db import transaction
from django.utils.dateparse import parse_datetime
from rest_framework import serializers

from communities.groups.models import Group
from communities.organizations.models import Organization
from content.models import Location, Topic
from content.serializers import (
    FaqSerializer,
    ImageSerializer,
    LocationSerializer,
    TopicSerializer,
)
from events.models import (
    Event,
    EventFaq,
    EventFlag,
    EventResource,
    EventSocialLink,
    EventSupportFromOrg,
    EventSupportFromUser,
    EventText,
    EventTime,
    Format,
)
from utils.utils import (
    validate_creation_and_deprecation_dates,
    validate_entity_exists,
)

logger = logging.getLogger(__name__)

# MARK: FAQ


class EventFaqSerializer(serializers.ModelSerializer[EventFaq]):
    """
    Serializer for EventFaq model data.
    """

    class Meta:
        model = EventFaq
        fields = "__all__"

    def validate_event(self, value: Event | UUID | str) -> Event:
        """
        Validate that the event exists.

        Parameters
        ----------
        value : Event | UUID | str
            The value to validate: an Event instance, UUID, or string id.

        Returns
        -------
        Event
            The validated Event instance.

        Raises
        ------
        serializers.ValidationError
            If the event does not exist.
        """
        return validate_entity_exists(
            manager=Event.objects, value=value, not_found_message="Event not found."
        )


# MARK: Resource


class EventResourceSerializer(serializers.ModelSerializer[EventResource]):
    """
    Serializer for EventResource model data.
    """

    topics = serializers.SlugRelatedField(
        queryset=Topic.objects.filter(active=True),
        many=True,
        slug_field="type",
        required=False,
        allow_null=True,
    )

    class Meta:
        model = EventResource
        fields = "__all__"
        read_only_fields = ["created_by"]

    def validate_event(self, value: Event | UUID | str) -> Event:
        """
        Validate that the event exists.

        Parameters
        ----------
        value : Event | UUID | str
            The value to validate: an Event instance, UUID, or string id.

        Returns
        -------
        Event
            The validated Event instance.

        Raises
        ------
        serializers.ValidationError
            If the event does not exist.
        """
        return validate_entity_exists(
            manager=Event.objects, value=value, not_found_message="Event not found."
        )


# Mark: Times


class EventTimesSerializer(serializers.ModelSerializer[EventTime]):
    """
    Serializer for EventTime model data.
    """

    class Meta:
        model = EventTime
        fields = "__all__"


# MARK: Social Link


class EventSocialLinkSerializer(serializers.ModelSerializer[EventSocialLink]):
    """
    Serializer for EventSocialLink model data.
    """

    class Meta:
        model = EventSocialLink
        fields = "__all__"

    def validate_event(self, value: Event | UUID | str) -> Event:
        """
        Validate that the event exists.

        Parameters
        ----------
        value : Event | UUID | str
            The value to validate: an Event instance, UUID, or string id.

        Returns
        -------
        Event
            The validated Event instance.

        Raises
        ------
        serializers.ValidationError
            If the event does not exist.
        """
        return validate_entity_exists(
            manager=Event.objects, value=value, not_found_message="Event not found."
        )


# MARK: Text


class EventTextSerializer(serializers.ModelSerializer[EventText]):
    """
    Serializer for EventText model data.
    """

    class Meta:
        model = EventText
        fields = "__all__"


# MARK: Organization


class EventOrganizationSerializer(serializers.ModelSerializer[Organization]):
    """
    Serializer for Organization model data specific to events.
    """

    class Meta:
        model = Organization
        fields = "__all__"


# MARK: Group


class EventGroupSerializer(serializers.ModelSerializer[Group]):
    """
    Serializer for Group model data specific to events.
    """

    class Meta:
        model = Group
        fields = "__all__"


# MARK: POST


def _normalize_event_time(time: dict[str, Any], local_tz: zoneinfo.ZoneInfo) -> None:
    """
    Normalize and validate a single event time entry in place.

    Parameters
    ----------
    time : dict[str, Any]
        A single event time entry to normalize.

    local_tz : zoneinfo.ZoneInfo
        The timezone to anchor all-day entries to.

    Raises
    ------
    ValidationError
        If an all-day entry has no date, or a timed entry is incomplete or
        has a start that is not before its end.
    """
    if time.get("all_day"):
        date = time.get("date")
        # For all-day events, create times in the local timezone
        # so that 00:00:00 to 23:59:59 stays in that timezone.
        if date is None:
            raise serializers.ValidationError(
                "Date must be provided for all-day events."
            )
        time["start_time"] = datetime.combine(
            date, datetime.min.time(), tzinfo=local_tz
        )
        time["end_time"] = datetime.combine(
            date, datetime.min.time(), tzinfo=local_tz
        ) + timedelta(days=1, seconds=-1)

        return

    start_time = time.get("start_time")
    end_time = time.get("end_time")

    if not start_time or not end_time:
        raise serializers.ValidationError(
            "Both start_time and end_time are required for each event time."
        )

    if start_time >= end_time:
        raise serializers.ValidationError(
            "start_time must be before end_time for each event time."
        )


def _prepare_event_times(times: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """
    Normalize and validate event time entries in place.

    All-day entries are expanded to 00:00:00 through 23:59:59 in the local
    timezone. Timed entries must provide a start before the end.

    Parameters
    ----------
    times : list[dict[str, Any]]
        Raw event time entries to normalize.

    Returns
    -------
    list[dict[str, Any]]
        The same entries with start_time and end_time populated.
    """
    local_tz = zoneinfo.ZoneInfo(settings.TIME_ZONE)

    for time in times:
        _normalize_event_time(time, local_tz)

    return times


class EventPOSTLocationSerializer(serializers.Serializer[Any]):
    """
    Serializer for event location during creation.
    """

    address_or_name = serializers.CharField(required=True, max_length=255)
    city = serializers.CharField(required=True, max_length=255)
    country_code = serializers.CharField(required=True)
    lat = serializers.CharField(required=True)
    lon = serializers.CharField(required=True)
    bbox = serializers.ListField(
        child=serializers.CharField(), required=False, allow_empty=True
    )


class EventPOSTTimesSerializer(serializers.Serializer[Any]):
    """
    Serializer for event times during creation.
    """

    date = serializers.DateField(required=False)
    all_day = serializers.BooleanField(required=True)
    start_time = serializers.DateTimeField(required=False)
    end_time = serializers.DateTimeField(required=False)


class EventPOSTSerializer(serializers.Serializer[Any]):
    """
    Serializer for creating events with related fields.
    """

    orgs: serializers.ListSerializer[Any] = serializers.ListSerializer(
        child=serializers.UUIDField(), required=True
    )
    groups: serializers.ListSerializer[Any] = serializers.ListSerializer(
        child=serializers.UUIDField(), required=False
    )
    iso = serializers.CharField(required=False, max_length=3, default="en")
    name = serializers.CharField(required=True)
    tagline = serializers.CharField(required=False, min_length=3, max_length=255)
    description = serializers.CharField(required=True, min_length=1, max_length=2500)
    location_type = serializers.ChoiceField(
        choices=[("physical", "Physical"), ("online", "Online")], required=True
    )
    type = serializers.ChoiceField(
        choices=[("learn", "Learn"), ("action", "Action")], required=True
    )
    topics: serializers.ListSerializer[Any] = serializers.ListSerializer(
        child=serializers.CharField(), required=True, max_length=255
    )
    online_location_link = serializers.URLField(required=False, allow_blank=True)
    location = EventPOSTLocationSerializer(required=False)
    times = EventPOSTTimesSerializer(required=True, many=True)
    iso = serializers.CharField(required=False, default="en", max_length=3)

    def validate(self, data: dict[str, Any]) -> dict[str, Any]:
        """
        Validate event creation data.

        Parameters
        ----------
        data : dict[str, Any]
            Event creation data dictionary to validate.

        Returns
        -------
        dict[str, Any]
            Validated data dictionary.

        Raises
        ------
        ValidationError
            If validation fails for any field.
        """
        orgs = data.pop("orgs")
        times: list[dict[str, Any]] = data.get("times") or []
        groups = data.pop("groups", None)
        topics = data.pop("topics", None)

        orgs = Organization.objects.filter(id__in=orgs)
        data["orgs"] = orgs

        _prepare_event_times(times)

        if topics:
            query_topics = Topic.objects.filter(type__in=topics, active=True)

            if len(query_topics) != len(topics):
                raise serializers.ValidationError(
                    "One or more topics are invalid or inactive."
                )

            data["topics"] = query_topics

        if groups:
            query_groups = Group.objects.filter(id__in=groups, org__in=orgs).distinct()

            if len(query_groups) != len(groups):
                raise serializers.ValidationError("One or more groups do not exist.")

            data["groups"] = query_groups

        return data

    def create(self, validated_data: dict[str, Any]) -> Event:
        """
        Create an event from validated data.

        Parameters
        ----------
        validated_data : dict[str, Any]
            Validated event creation data.

        Returns
        -------
        Event
            Created Event instance.
        """
        created_by = validated_data.pop("created_by")

        with transaction.atomic():
            location_type = validated_data.pop("location_type", None)
            location_data = validated_data.pop("location", None)
            orgs_data = validated_data.pop("orgs", [])
            groups_data = validated_data.pop("groups", [])
            topics_data = validated_data.pop("topics", [])
            times_data = validated_data.pop("times", [])
            description = validated_data.pop("description", "")
            iso = validated_data.pop("iso")

            if location_data and location_type == "physical":
                location = Location.objects.create(**location_data)
                validated_data["physical_location"] = location

            event = Event.objects.create(created_by=created_by, **validated_data)

            # Create EventText object with description.
            event_text = EventText.objects.create(
                event=event,
                iso=iso,
                primary=True,
                description=description,
            )
            event.texts.set([event_text])

            # Set many-to-many relationships.
            if orgs_data:
                event.orgs.set(orgs_data)
            if groups_data:
                event.groups.set(groups_data)
            if topics_data:
                event.topics.set(topics_data)

            if times_data:
                event_times = [
                    EventTime(
                        start_time=time_data.get("start_time"),
                        end_time=time_data.get("end_time"),
                        all_day=time_data.get("all_day", False),
                    )
                    for time_data in times_data
                ]
                EventTime.objects.bulk_create(event_times)
                event.times.set(event_times)

        return event


# MARK: Support


class EventSupportFromOrgSerializer(serializers.ModelSerializer[EventSupportFromOrg]):
    """
    Serializer for EventSupportFromOrg model data.
    """

    class Meta:
        model = EventSupportFromOrg
        fields = "__all__"
        extra_kwargs = {
            "event": {"read_only": True},
            "org_supporter": {"read_only": True},
            "creation_date": {"read_only": True},
        }

    def validate_event(self, value: Event | UUID | str) -> Event:
        """
        Validate that the event exists.

        Parameters
        ----------
        value : Event | UUID | str
            The value to validate: an Event instance, UUID, or string id.

        Returns
        -------
        Event
            The validated Event instance.

        Raises
        ------
        serializers.ValidationError
            If the event does not exist.
        """
        return validate_entity_exists(
            manager=Event.objects, value=value, not_found_message="Event not found."
        )


class EventSupportFromUserSerializer(serializers.ModelSerializer[EventSupportFromUser]):
    """
    Serializer for EventSupportFromUser model data.
    """

    class Meta:
        model = EventSupportFromUser
        fields = "__all__"
        extra_kwargs = {
            "event": {"read_only": True},
            "user_supporter": {"read_only": True},
            "creation_date": {"read_only": True},
        }

    def validate_event(self, value: Event | UUID | str) -> Event:
        """
        Validate that the event exists.

        Parameters
        ----------
        value : Event | UUID | str
            The value to validate: an Event instance, UUID, or string id.

        Returns
        -------
        Event
            The validated Event instance.

        Raises
        ------
        serializers.ValidationError
            If the event does not exist.
        """
        return validate_entity_exists(
            manager=Event.objects, value=value, not_found_message="Event not found."
        )


# MARK: Event


class EventSerializer(serializers.ModelSerializer[Event]):
    """
    Serializer for Event model data.
    """

    texts = EventTextSerializer(many=True, read_only=True)
    social_links = EventSocialLinkSerializer(many=True, read_only=True)
    physical_location = LocationSerializer()
    resources = EventResourceSerializer(many=True, read_only=True)
    faq_entries = FaqSerializer(source="faqs", many=True, read_only=True)
    orgs = EventOrganizationSerializer(many=True, read_only=True)
    groups = EventGroupSerializer(many=True, read_only=True)
    topics = TopicSerializer(many=True, read_only=True)
    times = EventTimesSerializer(many=True, read_only=True)

    icon_url = ImageSerializer(required=False)

    supporter_count = serializers.SerializerMethodField()
    is_supported_by_org = serializers.SerializerMethodField()
    is_supported_by_user = serializers.SerializerMethodField()

    class Meta:
        model = Event

        extra_kwargs = {
            "created_by": {"read_only": True},
        }
        exclude = ["org_supporters", "user_supporters"]

    def get_supporter_count(self, obj: Event) -> int:
        """
        Get the count of users who support the event.

        Parameters
        ----------
        obj : Event
            The event to check support for.

        Returns
        -------
        int
            The total organizations and users that support the event.
        """
        return int(
            getattr(obj, "_org_supporter_count", None) or obj.org_supporters.count()
        ) + int(
            getattr(obj, "_user_supporter_count", None) or obj.user_supporters.count()
        )

    def get_is_supported_by_org(self, obj: Organization) -> bool:
        """
        Check whether an event is supported by an organization that is derived via a request.

        Parameters
        ----------
        obj : Event
            The event to check supporters for.

        Returns
        -------
        bool
            Whether the included organization in the request supports the event or not.
        """
        annotated = obj.org_supporters.exists()
        if annotated is None:
            return False

        request = self.context.get("request")
        if request is None or not request.user.id:
            return False

        return bool(obj.org_supporters.filter(pk=request.user.pk).exists())

    def get_is_supported_by_user(self, obj: Event) -> bool:
        """
        Check whether an event is supported by a user that is derived via a request.

        Parameters
        ----------
        obj : Event
            The event to check supporters for.

        Returns
        -------
        bool
            Whether the included user in the request supports the event or not.
        """
        annotated = obj.user_supporters.exists()
        if annotated is None:
            return False

        request = self.context.get("request")
        if request is None or request.user.id is None:
            return False

        return bool(obj.user_supporters.filter(pk=request.user.id).exists())

    def validate(self, data: dict[str, str | int]) -> dict[str, str | int]:
        """
        Validate event data including time constraints and terms.

        Parameters
        ----------
        data : dict[str, str | int]
            Event data dictionary to validate.

        Returns
        -------
        dict[str, Union[str, int]]
            Validated data dictionary.

        Raises
        ------
        ValidationError
            If validation fails for any field.
        """

        start = data.get("start_time")
        end = data.get("end_time")

        # Verify start is before end if both times are provided.
        if start and end and self._invalid_dates(start, end):
            raise serializers.ValidationError(
                ("The start time cannot be after the end time."),
                code="invalid_time_order",
            )

        creation_date = data.get("creation_date")
        deletion_date = data.get("deletion_date")

        # Verify creation_date is before deletion_date if both times are provided.
        if (
            creation_date
            and deletion_date
            and self._invalid_dates(creation_date, deletion_date)
        ):
            raise serializers.ValidationError(
                (
                    "The creation date must be before the deletion date, and both of them should be a future date."
                ),
                code="invalid_date_order",
            )

        terms_checked = data.get("terms_checked")

        # If data.get("terms_checked") is False.
        if terms_checked and terms_checked is False:
            raise serializers.ValidationError(
                "You must accept the terms of service to create an event."
            )

        return data

    def create(self, validated_data: dict[str, Any]) -> Event:
        """
        Create event and associated text record.

        Parameters
        ----------
        validated_data : dict[str, Any]
            Dictionary of validated data for creating the event.

        Returns
        -------
        Event
            Created Event instance.
        """
        event = Event.objects.create(**validated_data)
        logger.info(f"Created Event with id {event.id}")

        if event:
            EventText.objects.create(event=event)
            logger.info(f"Created EventText for Event id {event.id}")

        return event

    def _invalid_dates(self, start: str | int, end: str | int) -> bool:
        """
        Validate that start date is before end date.

        Parameters
        ----------
        start : int, str
            A datetime or string for the start of a time period.

        end : int, str
            A datetime or string for the end of a time period.

        Returns
        -------
        bool
            True if the start is after the end time, or start is before current time (invalid).
            False otherwise (valid).
        """
        curr_dt = datetime.now(timezone.utc)
        # Convert to datetime if they're strings.
        start_dt = parse_datetime(start) if isinstance(start, str) else start
        end_dt = parse_datetime(end) if isinstance(end, str) else end

        return (
            isinstance(start_dt, datetime)
            and isinstance(end_dt, datetime)
            and (start_dt >= end_dt or start_dt < curr_dt)
        )


# MARK: PUT


class EventPUTSerializer(EventSerializer):
    """
    Serializer for updating events, including schedule and location.

    Subclasses EventSerializer so every scalar field that PUT already accepts
    keeps working, while making times and location writable without exposing
    the ISO_CHOICES constrained LocationSerializer to input.
    """

    times = EventPOSTTimesSerializer(many=True, required=False, write_only=True)  # type: ignore[assignment]
    location = EventPOSTLocationSerializer(required=False, write_only=True)
    online_location_link = serializers.URLField(
        required=False, allow_blank=True, allow_null=True, max_length=255
    )
    physical_location = LocationSerializer(read_only=True)

    class Meta(EventSerializer.Meta):
        pass

    def validate_times(self, value: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """
        Validate and normalize the schedule, rejecting an empty list.

        Parameters
        ----------
        value : list[dict[str, Any]]
            The submitted event time entries.

        Returns
        -------
        list[dict[str, Any]]
            Normalized event time entries.

        Raises
        ------
        ValidationError
            If the schedule is empty or an entry is invalid.
        """
        if not value:
            raise serializers.ValidationError("At least one event time is required.")

        return _prepare_event_times(value)

    def validate(self, data: dict[str, Any]) -> dict[str, Any]:
        """
        Validate location consistency when the location type is updated.

        Parameters
        ----------
        data : dict[str, Any]
            Event update data dictionary to validate.

        Returns
        -------
        dict[str, Any]
            Validated data dictionary.

        Raises
        ------
        ValidationError
            If an online event has no link or a physical event has no location.
        """
        data = super().validate(data)

        location_type = data.get("location_type")
        if "online_location_link" in data and not location_type:
            location_type = getattr(self.instance, "location_type", None)

        if location_type == "online":
            link = data.get(
                "online_location_link",
                getattr(self.instance, "online_location_link", None),
            )
            if not link:
                raise serializers.ValidationError(
                    "An online event requires an online location link."
                )

        elif location_type == "physical":
            location = data.get("location") or getattr(
                self.instance, "physical_location", None
            )
            if not location:
                raise serializers.ValidationError(
                    "A physical event requires a location."
                )

        return data

    def update(self, instance: Event, validated_data: dict[str, Any]) -> Event:
        """
        Update an event and keep its location and schedule consistent.

        Parameters
        ----------
        instance : Event
            The event being updated.

        validated_data : dict[str, Any]
            Validated update data.

        Returns
        -------
        Event
            The updated event.
        """
        times_data = validated_data.pop("times", None)
        location_data = validated_data.pop("location", None)
        location_type = validated_data.get("location_type")

        with transaction.atomic():
            event = super().update(instance, validated_data)

            if location_type == "online":
                self._clear_physical_location(event)

            elif location_type == "physical" and event.online_location_link:
                event.online_location_link = None
                event.save(update_fields=["online_location_link"])

            if location_data and event.location_type == "physical":
                self._apply_location(event, location_data)

            if times_data is not None:
                self._apply_times(event, times_data)

        return event

    def _clear_physical_location(self, event: Event) -> None:
        """
        Detach and delete the event's physical location, if any.

        Parameters
        ----------
        event : Event
            The event to clear the location from.
        """
        location = event.physical_location
        if location is not None:
            event.physical_location = None
            event.save(update_fields=["physical_location"])
            location.delete()

    def _apply_location(self, event: Event, location_data: dict[str, Any]) -> None:
        """
        Update the event's location in place, or create one if missing.

        Parameters
        ----------
        event : Event
            The physical event to set the location on.

        location_data : dict[str, Any]
            Validated location fields.
        """
        location = event.physical_location
        if location is None:
            event.physical_location = Location.objects.create(**location_data)
            event.save(update_fields=["physical_location"])

        else:
            for key, value in location_data.items():
                setattr(location, key, value)
            location.save()

    def _apply_times(self, event: Event, times_data: list[dict[str, Any]]) -> None:
        """
        Replace the event's schedule and delete any orphaned EventTime rows.

        Parameters
        ----------
        event : Event
            The event to set the schedule on.

        times_data : list[dict[str, Any]]
            Normalized event time entries.
        """
        old_time_ids = list(event.times.values_list("id", flat=True))

        event_times = [
            EventTime(
                start_time=time_data["start_time"],
                end_time=time_data["end_time"],
                all_day=time_data.get("all_day", False),
            )
            for time_data in times_data
        ]
        EventTime.objects.bulk_create(event_times)
        event.times.set(event_times)

        EventTime.objects.filter(id__in=old_time_ids, event__isnull=True).delete()


# MARK: Flag


class EventFlagSerializers(serializers.ModelSerializer[EventFlag]):
    """
    Serializers for EventFlag Model.
    """

    class Meta:
        model = EventFlag
        fields = "__all__"


# MARK: Format


class FormatSerializer(serializers.ModelSerializer[Event]):
    """
    Serializer for Format model data.
    """

    class Meta:
        model = Format
        fields = "__all__"

    def validate(self, data: dict[str, str | int]) -> dict[str, str | int]:
        """
        Validate format data including date constraints.

        Parameters
        ----------
        data : dict[str, str | int]
            Format data dictionary to validate with creation and deprecation dates.

        Returns
        -------
        dict[str, str | int]
            Validated data dictionary.

        Raises
        ------
        ValidationError
            If validation fails for dates.
        """
        validate_creation_and_deprecation_dates(data)

        return data
