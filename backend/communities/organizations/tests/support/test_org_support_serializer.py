# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from rest_framework import serializers

from authentication.factories import UserFactory
from communities.organizations.factories import OrganizationFactory
from communities.organizations.models import OrganizationSupportFromUser
from communities.organizations.serializers import (
    OrganizationSupportFromOrgSerializer,
    OrganizationSupportFromUserSerializer,
)

pytestmark = pytest.mark.django_db


def test_org_support_serializer_from_org_fields_are_read_only():
    serializer = OrganizationSupportFromOrgSerializer()

    assert serializer.fields["org"].read_only is True
    assert serializer.fields["org_supporter"].read_only is True
    assert serializer.fields["creation_date"].read_only is True


def test_org_support_serializer_from_user_fields_are_read_only():
    serializer = OrganizationSupportFromUserSerializer()

    assert serializer.fields["org"].read_only is True
    assert serializer.fields["user_supporter"].read_only is True
    assert serializer.fields["creation_date"].read_only is True


def test_org_support_serializer_from_org_validate_org_returns_existing_org():
    org = OrganizationFactory()
    serializer = OrganizationSupportFromOrgSerializer()

    assert serializer.validate_org(org.id) == org
    assert serializer.validate_org(org) == org


def test_org_support_serializer_from_user_validate_org_returns_existing_org():
    org = OrganizationFactory()
    serializer = OrganizationSupportFromUserSerializer()

    assert serializer.validate_org(org.id) == org
    assert serializer.validate_org(org) == org


def test_org_support_serializer_from_org_validate_org_rejects_missing_org():
    serializer = OrganizationSupportFromOrgSerializer()

    with pytest.raises(serializers.ValidationError, match="Organization not found."):
        serializer.validate_org("00000000-0000-0000-0000-000000000000")


def test_org_support_serializer_from_user_validate_org_rejects_missing_org():
    serializer = OrganizationSupportFromUserSerializer()

    with pytest.raises(serializers.ValidationError, match="Organization not found."):
        serializer.validate_org("00000000-0000-0000-0000-000000000000")


# Note: Tests for later when organizations can support entities.
# def test_org_support_serializer_from_org_create():
#     org = OrganizationFactory()
#     user = UserFactory()

#     support = OrganizationSupportFromOrgSerializer().create(
#         {"org": org, "user_supporter": user}
#     )

#     assert support.org == org
#     assert support.user_supporter == user
#     assert OrganizationSupportFromOrg.objects.filter(id=support.id).exists()


def test_org_support_serializer_from_user_create():
    org = OrganizationFactory()
    user = UserFactory()

    support = OrganizationSupportFromUserSerializer().create(
        {"org": org, "user_supporter": user}
    )

    assert support.org == org
    assert support.user_supporter == user
    assert OrganizationSupportFromUser.objects.filter(id=support.id).exists()
