# SPDX-License-Identifier: AGPL-3.0-or-later
from typing import Any

import pytest
from django.test import Client
from rest_framework import status
from rest_framework.test import APIClient

from authentication.models import UserModel
from communities.organizations.factories import OrganizationFactory
from communities.organizations.models import OrganizationSupportFromUser

pytestmark = pytest.mark.django_db

ORGANIZATIONS_ENDPOINT = "/v1/communities/organizations"


def _get_org_from_list(client: Client | APIClient, org_id: str) -> dict[str, Any]:
    response = client.get(path=f"{ORGANIZATIONS_ENDPOINT}?page_size=100")
    assert response.status_code == status.HTTP_200_OK

    results = response.json()["results"]
    return next(org for org in results if org["id"] == org_id)


def test_org_list_ok_200(client: Client) -> None:
    response = client.get(path=ORGANIZATIONS_ENDPOINT)

    assert response.status_code == status.HTTP_200_OK


def test_org_list_is_supported_by_user_true_for_supporter(
    authenticated_client: tuple[APIClient, UserModel],
) -> None:
    """
    The list returns isSupportedByUser as true for organizations the user supports.
    """
    client, user = authenticated_client
    org = OrganizationFactory()
    OrganizationSupportFromUser.objects.create(org=org, user_supporter=user)

    org_data = _get_org_from_list(client=client, org_id=str(org.id))

    assert org_data["isSupportedByUser"] is True


def test_org_list_is_supported_by_user_false_for_non_supporter(
    authenticated_client: tuple[APIClient, UserModel],
) -> None:
    """
    The list returns isSupportedByUser as false for organizations the user doesn't support.
    """
    client, _ = authenticated_client
    org = OrganizationFactory()

    org_data = _get_org_from_list(client=client, org_id=str(org.id))

    assert org_data["isSupportedByUser"] is False


def test_org_list_is_supported_by_user_false_for_anonymous_user(
    client: Client,
) -> None:
    """
    The list returns isSupportedByUser as false when no user is signed in.
    """
    org = OrganizationFactory()

    org_data = _get_org_from_list(client=client, org_id=str(org.id))

    assert org_data["isSupportedByUser"] is False
