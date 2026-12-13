// SPDX-License-Identifier: AGPL-3.0-or-later

// MARK: List

export async function listOrganizationSupports(): Promise<Support[]> {
  try {
    const response = await get(`/communities/organization_support_from_users`);
    return response.data;
  } catch (e) {
    const err = errorHandler(e);
    throw err;
  }
}

// MARK: Create

export async function createOrganizationUserSupport(
  orgId: string
): Promise<Support> {
  try {
    return await post(`/communities/organization_support_from_users/${orgId}`);
  } catch (e) {
    const err = errorHandler(e);
    throw err;
  }
}

// MARK: Delete

export async function deleteOrganizationUserSupport(
  orgId: string
): Promise<void> {
  try {
    await del(`/communities/organization_support_from_users/${orgId}`);
  } catch (e) {
    const err = errorHandler(e);
    throw err;
  }
}
