// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Unit tests for useOrganizationSupportMutations composable.
 * @see https://github.com/activist-org/activist/issues/1783
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import { useOrganizationSupportMutations } from "../../../../app/composables/mutations";
import { setupMutationMocks } from "../setup";

// MARK: Hoisted Mocks

const {
  createOrganizationUserSupport,
  deleteOrganizationUserSupport,
  invalidateOrganizationCache,
  invalidateOrganizationList,
  invalidateUserCache,
} = vi.hoisted(() => ({
  createOrganizationUserSupport: vi.fn(),
  deleteOrganizationUserSupport: vi.fn(),
  invalidateOrganizationCache: vi.fn(),
  invalidateOrganizationList: vi.fn(),
  invalidateUserCache: vi.fn(),
}));

// MARK: Module Mocks

vi.mock("../../../../app/services/communities/organization/support", () => ({
  createOrganizationUserSupport: (...args: unknown[]) =>
    createOrganizationUserSupport(...args),
  deleteOrganizationUserSupport: (...args: unknown[]) =>
    deleteOrganizationUserSupport(...args),
}));

vi.mock("../../../../app/composables/cache/useOrganizationCache", () => ({
  useOrganizationCache: () => ({
    invalidateOrganizationCache,
    invalidateOrganizationList,
    getKeyForOrganization: (id: string) => ["organization", id],
  }),
}));

vi.mock("../../../../app/composables/cache/useUserCache", () => ({
  useUserCache: () => ({ invalidateUserCache }),
}));

// MARK: Tests

describe("useOrganizationSupportMutations", () => {
  const orgId = ref("org-123");

  beforeEach(() => {
    orgId.value = "org-123";
    setupMutationMocks([
      createOrganizationUserSupport,
      deleteOrganizationUserSupport,
      invalidateOrganizationCache,
      invalidateOrganizationList,
      invalidateUserCache,
    ]);
  });

  describe("createSupport", () => {
    it("calls createOrganizationSupport with orgId and supporterType on success", async () => {
      const { createSupport } = useOrganizationSupportMutations(orgId);

      await createSupport();

      expect(createOrganizationUserSupport).toHaveBeenCalledWith("org-123");
    });

    it("invalidates the organization, organization list and user cache on success", async () => {
      const { createSupport } = useOrganizationSupportMutations(orgId);

      await createSupport();

      expect(invalidateOrganizationCache).toHaveBeenCalledWith("org-123");
      expect(invalidateOrganizationList).toHaveBeenCalled();
      expect(invalidateUserCache).toHaveBeenCalled();
    });

    it("does not call createOrganizationSupport when orgId is empty", async () => {
      orgId.value = "";
      const { createSupport } = useOrganizationSupportMutations(orgId);

      await createSupport();

      expect(createOrganizationUserSupport).not.toHaveBeenCalled();
    });

    it("optimistically increments the user supporter count before the request settles", async () => {
      const queryCache = globalThis.useQueryCacheMock();
      const previousOrg = {
        id: "org-123",
        supporterCount: 1,
        isSupportedByUser: false,
      };
      queryCache.getQueryData.mockReturnValueOnce(previousOrg);
      const { createSupport } = useOrganizationSupportMutations(orgId);

      await createSupport();

      expect(queryCache.setQueryData).toHaveBeenCalledWith(
        ["organization", "org-123"],
        {
          ...previousOrg,
          supporterCount: 2,
          isSupportedByUser: true,
        }
      );
    });

    it("rolls back the query cache and does not invalidate when the request fails", async () => {
      createOrganizationUserSupport.mockRejectedValue(
        new Error("Create failed")
      );
      const queryCache = globalThis.useQueryCacheMock();
      const previousOrg = {
        id: "org-123",
        supporterCount: 1,
        isSupportedByUser: false,
      };
      queryCache.getQueryData.mockReturnValueOnce(previousOrg);
      const { createSupport } = useOrganizationSupportMutations(orgId);

      await createSupport("user").catch(() => {});

      expect(queryCache.setQueryData).toHaveBeenLastCalledWith(
        ["organization", "org-123"],
        previousOrg
      );
      expect(invalidateOrganizationCache).not.toHaveBeenCalled();
    });
  });

  describe("deleteSupport", () => {
    it("calls deleteOrganizationSupport with orgId on success", async () => {
      const { deleteSupport } = useOrganizationSupportMutations(orgId);

      await deleteSupport();

      expect(deleteOrganizationUserSupport).toHaveBeenCalledWith("org-123");
    });

    it("invalidates the organization, organization list and user cache on success", async () => {
      const { deleteSupport } = useOrganizationSupportMutations(orgId);

      await deleteSupport();

      expect(invalidateOrganizationCache).toHaveBeenCalledWith("org-123");
      expect(invalidateOrganizationList).toHaveBeenCalled();
      expect(invalidateUserCache).toHaveBeenCalled();
    });

    it("does not call deleteOrganizationSupport when orgId is empty", async () => {
      orgId.value = "";
      const { deleteSupport } = useOrganizationSupportMutations(orgId);

      await deleteSupport();

      expect(deleteOrganizationUserSupport).not.toHaveBeenCalled();
    });

    it("optimistically decrements the user supporter count before the request settles", async () => {
      const queryCache = globalThis.useQueryCacheMock();
      const previousOrg = {
        id: "org-123",
        supporterCount: 2,
        isSupportedByUser: true,
      };
      queryCache.getQueryData.mockReturnValueOnce(previousOrg);
      const { deleteSupport } = useOrganizationSupportMutations(orgId);

      await deleteSupport();

      expect(queryCache.setQueryData).toHaveBeenCalledWith(
        ["organization", "org-123"],
        {
          ...previousOrg,
          supporterCount: 1,
        }
      );
    });

    it("rolls back the query cache and does not invalidate when the request fails", async () => {
      deleteOrganizationUserSupport.mockRejectedValue(
        new Error("Delete failed")
      );
      const queryCache = globalThis.useQueryCacheMock();
      const previousOrg = {
        id: "org-123",
        supporterCount: 2,
        isSupportedByUser: true,
      };
      queryCache.getQueryData.mockReturnValueOnce(previousOrg);
      const { deleteSupport } = useOrganizationSupportMutations(orgId);

      await deleteSupport().catch(() => {});

      expect(queryCache.setQueryData).toHaveBeenLastCalledWith(
        ["organization", "org-123"],
        previousOrg
      );
      expect(invalidateOrganizationCache).not.toHaveBeenCalled();
    });
  });

  describe("loading state", () => {
    it("returns a loading ref", () => {
      const { loading } = useOrganizationSupportMutations(orgId);

      expect(loading).toBeDefined();
      expect(typeof loading.value).toBe("boolean");
    });
  });
});
