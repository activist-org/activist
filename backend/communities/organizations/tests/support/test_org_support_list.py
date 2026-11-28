# SPDX-License-Identifier: AGPL-3.0-or-later
import pytest
from rest_framework import status
from rest_framework.test import APIClient

from communities.organizations.factories import OrganizationFactory
from communities.organizations.models import OrganizationSupportFromUser

pytestmark = pytest.mark.django_db

ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT = (
    "/v1/communities/organization_support_from_orgs"
)
ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT = (
    "/v1/communities/organization_support_from_users"
)

# Note: Tests for later when organizations can support entities.
# def test_org_support_from_org_list_ok_200(authenticated_client):
#     client, user = authenticated_client
#     org = OrganizationFactory()
#     support = OrganizationSupportFromOrg.objects.create(org=org, org_supporter=user)

#     response = client.get(path=ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()
#     results = response_body[0]

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 1  # Note: For pagination later
#     assert len(response_body) == 1
#     assert results["id"] == str(support.id)
#     assert results["org"] == str(org.id)
#     assert results["orgSupporter"] == str(user.id)


def test_org_support_from_user_list_ok_200(authenticated_client):
    client, user = authenticated_client
    org = OrganizationFactory()
    support = OrganizationSupportFromUser.objects.create(org=org, user_supporter=user)

    response = client.get(path=ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT)
    response_body = response.json()
    results = response_body[0]

    assert response.status_code == status.HTTP_200_OK
    # assert response_body["count"] == 1  # Note: For pagination later
    assert len(response_body) == 1
    assert results["id"] == str(support.id)
    assert results["org"] == str(org.id)
    assert results["userSupporter"] == str(user.id)


# Note: Tests for later when organizations can support entities.
# def test_org_support_from_org_list_empty_ok_200(authenticated_client):
#     client, user = authenticated_client

#     response = client.get(path=ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 0  # Note: For pagination later
#     assert response_body["results"] == []


def test_org_support_from_user_list_empty_ok_200(authenticated_client):
    client, user = authenticated_client

    response = client.get(path=ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT)
    response_body = response.json()

    assert response.status_code == status.HTTP_200_OK
    # assert response_body["count"] == 0  # Note: For pagination later
    assert response_body == []


# Note: Tests for later when organizations can support entities.
# def test_org_support_from_org_list_unauthenticated_ok_200():
#     client = APIClient()

#     response = client.get(path=ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT)
#     response_body = response.json()

#     assert response.status_code == status.HTTP_200_OK
#     # assert response_body["count"] == 0  # Note: For pagination later
#     assert response_body["results"] == []


def test_org_support_from_user_list_unauthenticated_unauthorized_401():
    client = APIClient()
    response = client.get(path=ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT)

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
