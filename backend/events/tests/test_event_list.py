# SPDX-License-Identifier: AGPL-3.0-or-later
from typing import Any

import pytest
from django.test import Client
from rest_framework import status
from rest_framework.test import APIClient

from authentication.models import UserModel
from events.factories import EventFactory
from events.models import EventSupportFromUser

pytestmark = pytest.mark.django_db

EVENTS_ENDPOINT = "/v1/events/events"


def _get_event_from_list(client: Client | APIClient, event_id: str) -> dict[str, Any]:
    response = client.get(path=f"{EVENTS_ENDPOINT}?page_size=100")
    assert response.status_code == status.HTTP_200_OK

    results = response.json()["results"]
    return next(event for event in results if event["id"] == event_id)


def test_event_list_ok_200(client: Client) -> None:
    """
    List Events.
    """
    response = client.get(path=EVENTS_ENDPOINT)

    assert response.status_code == status.HTTP_200_OK


def test_event_list_is_supported_by_user_true_for_supporter(
    authenticated_client: tuple[APIClient, UserModel],
) -> None:
    """
    The list returns isSupportedByUser as true for events the user supports.
    """
    client, user = authenticated_client
    event = EventFactory()
    EventSupportFromUser.objects.create(event=event, user_supporter=user)

    event_data = _get_event_from_list(client=client, event_id=str(event.id))

    assert event_data["isSupportedByUser"] is True


def test_event_list_is_supported_by_user_false_for_non_supporter(
    authenticated_client: tuple[APIClient, UserModel],
) -> None:
    """
    The list returns isSupportedByUser as false for events the user doesn't support.
    """
    client, _ = authenticated_client
    event = EventFactory()

    event_data = _get_event_from_list(client=client, event_id=str(event.id))

    assert event_data["isSupportedByUser"] is False


def test_event_list_is_supported_by_user_false_for_anonymous_user(
    client: Client,
) -> None:
    """
    The list returns isSupportedByUser as false when no user is signed in.
    """
    event = EventFactory()

    event_data = _get_event_from_list(client=client, event_id=str(event.id))

    assert event_data["isSupportedByUser"] is False
