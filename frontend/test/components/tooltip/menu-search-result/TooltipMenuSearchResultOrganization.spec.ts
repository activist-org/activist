// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import TooltipMenuSearchResultOrganization from "../../../../app/components/tooltip/menu-search-result/TooltipMenuSearchResultOrganization.vue";
import { createMockOrganization } from "../../../mocks/factories";
import render from "../../../render";

const {
  mockCreateSupport,
  mockDeleteSupport,
  mockIsUserSignedIn,
  mockOpenModal,
} = vi.hoisted(() => ({
  mockCreateSupport: vi.fn(),
  mockDeleteSupport: vi.fn(),
  mockIsUserSignedIn: { value: false },
  mockOpenModal: vi.fn(),
}));

mockNuxtImport("useModalHandlers", () => () => ({ openModal: mockOpenModal }));
mockNuxtImport("useTabNavigationEmit", () => () => ({
  handleTabPress: vi.fn(),
}));
mockNuxtImport("useUser", () => () => ({
  isUserSignedIn: ref(mockIsUserSignedIn.value),
}));
mockNuxtImport("useOrganizationSupportMutations", () => () => ({
  createSupport: mockCreateSupport,
  deleteSupport: mockDeleteSupport,
  loading: ref(false),
}));

const stubs = {
  TooltipBase: { template: "<div><slot /></div>" },
  BtnAction: {
    emits: ["click"],
    props: ["ariaLabel", "label"],
    template:
      '<button :data-testid="ariaLabel" @click="$emit(\'click\')">{{ label }}</button>',
  },
};

describe("TooltipMenuSearchResultOrganization", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsUserSignedIn.value = false;
  });

  it("opens the share modal for the selected organization", async () => {
    const organization = createMockOrganization({ id: "tooltip-org-id" });
    await render(TooltipMenuSearchResultOrganization, {
      props: { organization },
      global: { stubs },
    });

    await fireEvent.click(
      screen.getByTestId("i18n._global.share_organization_aria_label")
    );

    expect(mockOpenModal).toHaveBeenCalledWith({ organization });
  });

  it("hides the support button when the user is not signed in", async () => {
    const organization = createMockOrganization({ id: "tooltip-org-id" });
    await render(TooltipMenuSearchResultOrganization, {
      props: { organization },
      global: { stubs },
    });

    expect(
      screen.queryByTestId("i18n._global.support_organization_aria_label")
    ).toBeNull();
  });

  it("supports an organization the user doesn't support yet", async () => {
    mockIsUserSignedIn.value = true;
    const organization = createMockOrganization({
      id: "tooltip-org-id",
      isSupportedByUser: false,
    });
    await render(TooltipMenuSearchResultOrganization, {
      props: { organization },
      global: { stubs },
    });

    const button = screen.getByTestId(
      "i18n._global.support_organization_aria_label"
    );
    expect(button.textContent).toBe("i18n._global.support");

    await fireEvent.click(button);

    expect(mockCreateSupport).toHaveBeenCalledOnce();
    expect(mockDeleteSupport).not.toHaveBeenCalled();
  });

  it("removes support from an organization the user already supports", async () => {
    mockIsUserSignedIn.value = true;
    const organization = createMockOrganization({
      id: "tooltip-org-id",
      isSupportedByUser: true,
    });
    await render(TooltipMenuSearchResultOrganization, {
      props: { organization },
      global: { stubs },
    });

    const button = screen.getByTestId(
      "i18n.components.tooltip_menu_search_result_organization.remove_support_aria_label"
    );
    expect(button.textContent).toBe(
      "i18n.components.tooltip.menu_search_result._global.remove_support"
    );

    await fireEvent.click(button);

    expect(mockDeleteSupport).toHaveBeenCalledOnce();
    expect(mockCreateSupport).not.toHaveBeenCalled();
  });
});
