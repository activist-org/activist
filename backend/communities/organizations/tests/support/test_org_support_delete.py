# SPDX-License-Identifier: AGPL-3.0-or-later
from uuid import uuid4

import pytest
from rest_framework import status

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
# def test_org_support_delete_from_org_no_content_204(authenticated_client):
#     client, user = authenticated_client
#     org = OrganizationFactory()
#     support = OrganizationSupportFromOrg.objects.create(org=org, org_supporter=user)

#     response = client.delete(path=f"{ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT}/{org.id}")

#     assert response.status_code == status.HTTP_204_NO_CONTENT
#     assert not OrganizationSupportFromOrg.objects.filter(id=support.id).exists()


def test_org_support_delete_from_user_no_content_204(authenticated_client):
    client, user = authenticated_client
    org = OrganizationFactory()
    support = OrganizationSupportFromUser.objects.create(org=org, user_supporter=user)

    response = client.delete(path=f"{ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT}/{org.id}")

    assert response.status_code == status.HTTP_204_NO_CONTENT
    assert not OrganizationSupportFromUser.objects.filter(id=support.id).exists()


# Note: Tests for later when organizations can support entities.
# def test_org_support_delete_from_org_not_found_404(authenticated_client):
#     client, user = authenticated_client

#     response = client.delete(path=f"{ORGANIZATION_SUPPORT_FROM_ORG_ENDPOINT}/{uuid4()}")
#     response_body = response.json()

#     assert response.status_code == status.HTTP_404_NOT_FOUND
#     assert response_body["detail"] == "OrganizationSupport for org from organization does not exist for the delete action."


def test_org_support_delete_from_user_not_found_404(authenticated_client):
    client, user = authenticated_client

    response = client.delete(
        path=f"{ORGANIZATION_SUPPORT_FROM_USER_ENDPOINT}/{uuid4()}"
    )
    response_body = response.json()

    assert response.status_code == status.HTTP_404_NOT_FOUND
    assert (
        response_body["detail"]
        == "OrganizationSupport for organization from user does not exist for the delete action."
    )
