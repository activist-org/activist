# SPDX-License-Identifier: AGPL-3.0-or-later
"""
Test cases for updating events.
"""

from datetime import datetime, timezone

import pytest
from django.test import Client
from rest_framework import status

from content.models import Location
from events.factories import EventFactory, EventTimeFactory
from events.models import EventTime

pytestmark = pytest.mark.django_db


# MARK: Helpers


def _create_physical_event(user):
    """
    Create a physical event owned by user with a known location and one time.

    Parameters
    ----------
    user : UserModel
        The owner of the event.

    Returns
    -------
    tuple[Event, Location, EventTime]
        The event, its location and its single event time.
    """
    location = Location.objects.create(
        address_or_name="Old Address",
        city="Rome",
        country_code="en",
        lat="41.9",
        lon="12.5",
        bbox=["1", "2", "3", "4"],
    )
    event_time = EventTimeFactory()
    event = EventFactory.create(
        created_by=user,
        location_type="physical",
        online_location_link=None,
        physical_location=location,
        times=[event_time],
    )

    return event, location, event_time


def _create_online_event(user):
    """
    Create an online event owned by user with a link and one time.

    Parameters
    ----------
    user : UserModel
        The owner of the event.

    Returns
    -------
    tuple[Event, EventTime]
        The event and its single event time.
    """
    event_time = EventTimeFactory()
    event = EventFactory.create(
        created_by=user,
        location_type="online",
        online_location_link="https://example.com/live",
        physical_location=None,
        times=[event_time],
    )

    return event, event_time


# MARK: Unauthenticated


def test_event_update_unauthenticated_unauthorized_401(client: Client) -> None:
    """
    Unauthenticated user receives 401 when trying to update an event.

    Parameters
    ----------
    client : Client
        An unauthenticated Django test client.
    """
    event = EventFactory.create()

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"name": "updated_name"},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_401_UNAUTHORIZED


# MARK: Non-Owner


def test_event_update_non_owner_forbidden_403(authenticated_client) -> None:
    """
    Authenticated user who is not the owner receives 403 when trying to update.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event = EventFactory.create()

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "name": "test_name",
            "type": "test_type",
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_403_FORBIDDEN

    response_body = response.json()
    assert response_body["detail"] == "User not authorized."


# MARK: Owner


def test_event_update_owner_ok_200(authenticated_client) -> None:
    """
    Owner of the event can successfully update it.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event = EventFactory.create(created_by=user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"name": "updated_event_name"},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    response_body = response.json()
    assert response_body["name"] == "updated_event_name"


# MARK: Times


def test_event_update_replaces_times(authenticated_client) -> None:
    """
    Owner can replace the schedule and old EventTime rows are removed.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, old_time = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "times": [
                {
                    "all_day": False,
                    "start_time": "2030-01-01T10:00:00Z",
                    "end_time": "2030-01-01T12:00:00Z",
                }
            ]
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    response_body = response.json()
    assert len(response_body["times"]) == 1
    assert response_body["times"][0]["allDay"] is False
    assert not EventTime.objects.filter(id=old_time.id).exists()


def test_event_update_all_day_time_normalized(authenticated_client) -> None:
    """
    An all-day entry is stored as 00:00:00 to 23:59:59 UTC.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"times": [{"all_day": True, "date": "2030-01-01"}]},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    stored = EventTime.objects.get(event=event)
    assert stored.all_day is True
    assert stored.start_time == datetime(2030, 1, 1, 0, 0, 0, tzinfo=timezone.utc)
    assert stored.end_time == datetime(2030, 1, 1, 23, 59, 59, tzinfo=timezone.utc)


def test_event_update_time_start_not_before_end_bad_request_400(
    authenticated_client,
) -> None:
    """
    A timed entry with start_time not before end_time is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "times": [
                {
                    "all_day": False,
                    "start_time": "2030-01-01T12:00:00Z",
                    "end_time": "2030-01-01T10:00:00Z",
                }
            ]
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_event_update_all_day_without_date_bad_request_400(
    authenticated_client,
) -> None:
    """
    An all-day entry without a date is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"times": [{"all_day": True}]},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_event_update_empty_times_bad_request_400(authenticated_client) -> None:
    """
    An empty schedule is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"times": []},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


# MARK: Location


def test_event_update_address_in_place(authenticated_client) -> None:
    """
    Owner updates the address of a physical event, reusing the Location row.

    A country code outside ISO_CHOICES pins the fix for the create serializer.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, location, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "location": {
                "address_or_name": "New Address",
                "city": "Milan",
                "country_code": "it",
                "lat": "45.4",
                "lon": "9.2",
                "bbox": ["1", "2", "3", "4"],
            }
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    response_body = response.json()
    assert response_body["physicalLocation"]["addressOrName"] == "New Address"
    assert response_body["physicalLocation"]["countryCode"] == "it"

    event.refresh_from_db()
    assert event.physical_location is not None
    assert event.physical_location.id == location.id
    assert Location.objects.filter(id=location.id).count() == 1


def test_event_update_address_too_long_bad_request_400(authenticated_client) -> None:
    """
    An address longer than the database column is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, location, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "location": {
                "address_or_name": "A" * 300,
                "city": "Milan",
                "country_code": "it",
                "lat": "45.4",
                "lon": "9.2",
            }
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST

    location.refresh_from_db()
    assert location.address_or_name == "Old Address"


@pytest.mark.parametrize(
    "data",
    [
        {"location_type": "online", "online_location_link": "javascript:alert(1)"},
        {"location_type": "online", "online_location_link": ""},
        {"online_location_link": ""},
        {"online_location_link": None},
    ],
)
def test_event_update_invalid_online_link_bad_request_400(
    authenticated_client, data
) -> None:
    """
    An unsafe or empty link is rejected and the saved link is kept.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.

    data : dict[str, str | None]
        The invalid update to send.
    """
    client, user = authenticated_client

    event, _ = _create_online_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data=data,
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST

    event.refresh_from_db()
    assert event.online_location_link == "https://example.com/live"


def test_event_update_physical_to_online(authenticated_client) -> None:
    """
    Switching a physical event to online deletes the Location and sets the link.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, location, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "location_type": "online",
            "online_location_link": "https://example.com/stream",
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    response_body = response.json()
    assert response_body["physicalLocation"] is None
    assert response_body["onlineLocationLink"] == "https://example.com/stream"
    assert not Location.objects.filter(id=location.id).exists()


def test_event_update_online_to_physical(authenticated_client) -> None:
    """
    Switching an online event to physical creates a Location and clears the link.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _ = _create_online_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "location_type": "physical",
            "location": {
                "address_or_name": "Some Hall",
                "city": "Milan",
                "country_code": "it",
                "lat": "45.4",
                "lon": "9.2",
                "bbox": ["1", "2", "3", "4"],
            },
        },
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_200_OK

    response_body = response.json()
    assert response_body["physicalLocation"] is not None
    assert response_body["physicalLocation"]["city"] == "Milan"

    event.refresh_from_db()
    assert not event.online_location_link


def test_event_update_online_without_link_bad_request_400(authenticated_client) -> None:
    """
    Switching to online without a link is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"location_type": "online", "online_location_link": ""},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_event_update_physical_without_location_bad_request_400(
    authenticated_client,
) -> None:
    """
    Switching to physical without any location is rejected.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _ = _create_online_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={"location_type": "physical"},
        content_type="application/json",
    )

    assert response.status_code == status.HTTP_400_BAD_REQUEST


def test_event_update_nested_physical_location_no_500(authenticated_client) -> None:
    """
    The old nested physical_location key no longer triggers a 500.

    Parameters
    ----------
    authenticated_client : tuple[APIClient, UserModel]
        An authenticated client with a test user.
    """
    client, user = authenticated_client

    event, _, _ = _create_physical_event(user)

    response = client.put(
        path=f"/v1/events/events/{event.id}",
        data={
            "physical_location": {
                "address_or_name": "Ignored",
                "city": "Milan",
                "country_code": "it",
                "lat": "45.4",
                "lon": "9.2",
            }
        },
        content_type="application/json",
    )

    assert response.status_code != status.HTTP_500_INTERNAL_SERVER_ERROR
