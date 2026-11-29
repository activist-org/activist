# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from rest_framework import serializers

from authentication.factories import UserFactory
from events.factories import EventFactory
from events.models import EventSupportFromUser
from events.serializers import (
    EventSupportFromOrgSerializer,
    EventSupportFromUserSerializer,
)

pytestmark = pytest.mark.django_db


def test_event_support_serializer_from_org_fields_are_read_only():
    serializer = EventSupportFromOrgSerializer()

    assert serializer.fields["event"].read_only is True
    assert serializer.fields["org_supporter"].read_only is True
    assert serializer.fields["creation_date"].read_only is True


def test_event_support_serializer_from_user_fields_are_read_only():
    serializer = EventSupportFromUserSerializer()

    assert serializer.fields["event"].read_only is True
    assert serializer.fields["user_supporter"].read_only is True
    assert serializer.fields["creation_date"].read_only is True


def test_event_support_serializer_from_org_validate_event_returns_existing_event():
    event = EventFactory()
    serializer = EventSupportFromOrgSerializer()

    assert serializer.validate_event(event.id) == event
    assert serializer.validate_event(event) == event


def test_event_support_serializer_from_user_validate_event_returns_existing_event():
    event = EventFactory()
    serializer = EventSupportFromUserSerializer()

    assert serializer.validate_event(event.id) == event
    assert serializer.validate_event(event) == event


def test_event_support_serializer_from_org_validate_event_rejects_missing_event():
    serializer = EventSupportFromOrgSerializer()

    with pytest.raises(serializers.ValidationError, match="Event not found."):
        serializer.validate_event("00000000-0000-0000-0000-000000000000")


def test_event_support_serializer_from_user_validate_event_rejects_missing_event():
    serializer = EventSupportFromUserSerializer()

    with pytest.raises(serializers.ValidationError, match="Event not found."):
        serializer.validate_event("00000000-0000-0000-0000-000000000000")


# Note: Tests for later when organizations can support entities.
# def test_event_support_serializer_from_org_create():
#     event = EventFactory()
#     user = UserFactory()

#     support = EventSupportFromOrgSerializer().create(
#         {"event": event, "user_supporter": user}
#     )

#     assert support.event == event
#     assert support.user_supporter == user
#     assert EventSupportFromOrg.objects.filter(id=support.id).exists()


def test_event_support_serializer_from_user_create():
    event = EventFactory()
    user = UserFactory()

    support = EventSupportFromUserSerializer().create(
        {"event": event, "user_supporter": user}
    )

    assert support.event == event
    assert support.user_supporter == user
    assert EventSupportFromUser.objects.filter(id=support.id).exists()
