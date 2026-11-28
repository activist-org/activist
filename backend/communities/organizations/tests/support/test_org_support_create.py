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
# def test_org_support_create_from_org_created_201(authenticated_client):
#     client, user = authenticated_client
#     org = OrganizationFactory()

#     response = client.post(
#         path=f"{ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT}/{org.id}", data={}
#     )

#     assert response.status_code == status.HTTP_201_CREATED
#     assert OrganizationSupportFromOrg.objects.filter(org=org, org_supporter=user).exists()


def test_org_support_create_from_user_created_201(authenticated_client):
    client, user = authenticated_client
    org = OrganizationFactory()

    response = client.post(
        path=f"{ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT}/{org.id}", data={}
    )

    assert response.status_code == status.HTTP_201_CREATED
    assert OrganizationSupportFromUser.objects.filter(
        org=org, user_supporter=user
    ).exists()


# Note: Tests for later when organizations can support entities.
# def test_org_support_create_from_org_unauthorized_401():
#     client = APIClient()
#     org = OrganizationFactory()

#     response = client.post(
#         path=f"{ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT}/{org.id}", data={}
#     )
#     response_body = response.json()

#     assert response.status_code == status.HTTP_401_UNAUTHORIZED
#     assert response_body["detail"] == "Authentication credentials were not provided."


def test_org_support_create_from_user_unauthorized_401():
    client = APIClient()
    org = OrganizationFactory()

    response = client.post(
        path=f"{ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT}/{org.id}", data={}
    )
    response_body = response.json()

    assert response.status_code == status.HTTP_401_UNAUTHORIZED
    assert response_body["detail"] == "Authentication credentials were not provided."
