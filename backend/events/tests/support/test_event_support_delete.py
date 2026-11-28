# SPDX-License-Identifier: AGPL-3.0-or-later
from uuid import uuid4

import pytest
from rest_framework import status

from events.factories import EventFactory
from events.models import EventSupportFromUser

pytestmark = pytest.mark.django_db

EVENT_SUPPORT_FROM_ORG_ENDPOINT = "/v1/events/event_support_from_orgs"
EVENT_SUPPORT_FROM_USER_ENDPOINT = "/v1/events/event_support_from_users"


# Note: Tests for later when organizations can support entities.
# def test_event_support_from_org_delete_no_content_204(authenticated_client):
#     client, user = authenticated_client
#     event = EventFactory()
#     support = EventSupportFromOrg.objects.create(event=event, org_supporter=user)

#     response = client.delete(path=f"{EVENT_SUPPORT_FROM_ORG_ENDPOINT}/{event.id}")

#     assert response.status_code == status.HTTP_204_NO_CONTENT
#     assert not EventSupportFromOrg.objects.filter(id=support.id).exists()


def test_event_support_from_user_delete_no_content_204(authenticated_client):
    client, user = authenticated_client
    event = EventFactory()
    support = EventSupportFromUser.objects.create(event=event, user_supporter=user)

    response = client.delete(path=f"{EVENT_SUPPORT_FROM_USER_ENDPOINT}/{event.id}")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not EventSupportFromUser.objects.filter(id=support.id).exists()


# Note: Tests for later when organizations can support entities.
# def test_event_support_from_org_delete_not_found_404(authenticated_client):
#     client, user = authenticated_client

#     response = client.delete(path=f"{EVENT_SUPPORT_FROM_ORG_ENDPOINT}/{uuid4()}")
#     response_body = response.json()

#     assert response.status_code == status.HTTP_404_NOT_FOUND
#     assert response_body["detail"] == "EventSupport for event from organization does not exist for the delete action."


def test_event_support_from_user_delete_not_found_404(authenticated_client):
    client, user = authenticated_client

    response = client.delete(path=f"{EVENT_SUPPORT_FROM_USER_ENDPOINT}/{uuid4()}")
    response_body = response.json()

    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert (
        response_body["detail"]
        == "EventSupport for event from user does not exist for the delete action."
    )
