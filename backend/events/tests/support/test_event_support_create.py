# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from rest_framework import status
from rest_framework.test import APIClient

from events.factories import EventFactory
from events.models import EventSupportFromUser

pytestmark = pytest.mark.django_db

EVENT_SUPPORT_FROM_ORG_ENDPOINT = "/v1/events/event_support_from_orgs"
EVENT_SUPPORT_FROM_USER_ENDPOINT = "/v1/events/event_support_from_users"


# Note: Tests for later when organizations can support entities.
# def test_event_support_create_from_org_created_201(authenticated_client):
#     client, user = authenticated_client
#     event = EventFactory()

#     response = client.post(
#         path=f"{EVENT_SUPPORT_FROM_ORG_ENDPOINT}/{event.id}", data={}
#     )

#     assert response.status_code == status.HTTP_201_CREATED
#     assert EventSupportFromOrg.objects.filter(event=event, org_supporter=user).exists()


def test_event_support_create_from_user_created_201(authenticated_client):
    client, user = authenticated_client
    event = EventFactory()

    response = client.post(
        path=f"{EVENT_SUPPORT_FROM_USER_ENDPOINT}/{event.id}", data={}
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert EventSupportFromUser.objects.filter(
        event=event, user_supporter=user
    ).exists()


# Note: Tests for later when organizations can support entities.
# def test_event_support_create_from_org_unauthorized_401():
#     client = APIClient()
#     event = EventFactory()

#     response = client.post(
#         path=f"{EVENT_SUPPORT_FROM_ORG_ENDPOINT}/{event.id}", data={}
#     )
#     response_body = response.json()

#     assert response.status_code == status.HTTP_401_UNAUTHORIZED
#     assert response_body["detail"] == "Authentication credentials were not provided."


def test_event_support_create_from_user_unauthorized_401():
    client = APIClient()
    event = EventFactory()

    response = client.post(
        path=f"{EVENT_SUPPORT_FROM_USER_ENDPOINT}/{event.id}", data={}
    )
    response_body = response.json()

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response_body["detail"] == "Authentication credentials were not provided."
