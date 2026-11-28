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
# def test_event_support_from_org_list_ok_200(authenticated_client):
#     client, user = authenticated_client
#     event = EventFactory()
#     support = EventSupportFromOrg.objects.create(event=event, org_supporter=user)

#     response = client.get(path=EVENT_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()
#     results = response_body[0]

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 1  # Note: For pagination later
#     assert len(response_body) == 1
#     assert results["id"] == str(support.id)
#     assert results["event"] == str(event.id)
#     assert results["orgSupporter"] == str(user.id)


def test_event_support_from_user_list_ok_200(authenticated_client):
    client, user = authenticated_client
    event = EventFactory()
    support = EventSupportFromUser.objects.create(event=event, user_supporter=user)

    response = client.get(path=EVENT_SUPPORT_FROM_USER_ENDPOINT)
    response_body = response.json()
    results = response_body[0]

    assert response.status_code == status.HTTP_200_OK
    # assert response_body["count"] == 1  # Note: For pagination later
    assert len(response_body) == 1
    assert results["id"] == str(support.id)
    assert results["event"] == str(event.id)
    assert results["userSupporter"] == str(user.id)


# Note: Tests for later when organizations can support entities.
# def test_event_support_from_org_list_empty_ok_200(authenticated_client):
#     client, user = authenticated_client

#     response = client.get(path=EVENT_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 0  # Note: For pagination later
#     assert response_body["results"] == []


def test_event_support_from_user_list_empty_ok_200(authenticated_client):
    client, user = authenticated_client

    response = client.get(path=EVENT_SUPPORT_FROM_USER_ENDPOINT)
    response_body = response.json()

    assert response.status_code == status.HTTP_200_OK
    # assert response_body["count"] == 0  # Note: For pagination later
    assert response_body == []


# Note: Tests for later when organizations can support entities.
# def test_event_support_from_org_list_unauthenticated_ok_200():
#     client = APIClient()

#     response = client.get(path=EVENT_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 0  # Note: For pagination later
#     assert response_body["results"] == []


def test_event_support_from_user_list_unauthenticated_unauthorized_401():
    client = APIClient()
    response = client.get(path=EVENT_SUPPORT_FROM_USER_ENDPOINT)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
