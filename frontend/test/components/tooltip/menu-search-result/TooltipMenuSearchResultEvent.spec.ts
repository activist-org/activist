// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ref } from "vue";

import TooltipMenuSearchResultEvent from "../../../../app/components/tooltip/menu-search-result/TooltipMenuSearchResultEvent.vue";
import { createMockEvent } from "../../../mocks/factories";
import render from "../../../render";

const {
  mockCreateSupport,
  mockDeleteSupport,
  mockDownloadEventCalendar,
  mockIsUserSignedIn,
} = vi.hoisted(() => ({
  mockCreateSupport: vi.fn(),
  mockDeleteSupport: vi.fn(),
  mockDownloadEventCalendar: vi.fn(),
  mockIsUserSignedIn: { value: false },
}));

mockNuxtImport("useDownloadEventCalendar", () => () => ({
  downloadEventCalendar: mockDownloadEventCalendar,
}));
mockNuxtImport("useModalHandlers", () => () => ({ openModal: vi.fn() }));
mockNuxtImport("useTabNavigationEmit", () => () => ({
  handleTabPress: vi.fn(),
}));
mockNuxtImport("useUser", () => () => ({
  isUserSignedIn: ref(mockIsUserSignedIn.value),
}));
mockNuxtImport("useEventSupportMutations", () => () => ({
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

describe("TooltipMenuSearchResultEvent", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockIsUserSignedIn.value = false;
  });

  it("downloads the calendar entry for the selected event", async () => {
    const event = createMockEvent({ id: "tooltip-event-id" });
    await render(TooltipMenuSearchResultEvent, {
      props: { event },
      global: { stubs },
    });

    await fireEvent.click(
      screen.getByTestId("i18n._global.subscribe_to_event_aria_label")
    );

    expect(mockDownloadEventCalendar).toHaveBeenCalledOnce();
    expect(mockDownloadEventCalendar).toHaveBeenCalledWith("tooltip-event-id");
  });

  it("relies on the native click for Enter activation", async () => {
    const event = createMockEvent({ id: "tooltip-event-id" });
    await render(TooltipMenuSearchResultEvent, {
      props: { event },
      global: { stubs },
    });
    const button = screen.getByTestId(
      "i18n._global.subscribe_to_event_aria_label"
    );

    await fireEvent.keyDown(button, { key: "Enter", code: "Enter" });
    await fireEvent.click(button);

    expect(mockDownloadEventCalendar).toHaveBeenCalledOnce();
    expect(mockDownloadEventCalendar).toHaveBeenCalledWith("tooltip-event-id");
  });

  // MARK: Support

  it("hides the support button when the user is not signed in", async () => {
    const event = createMockEvent({ id: "tooltip-event-id" });
    await render(TooltipMenuSearchResultEvent, {
      props: { event },
      global: { stubs },
    });

    expect(
      screen.queryByTestId("i18n._global.support_event_aria_label")
    ).toBeNull();
  });

  it("supports an event the user doesn't support yet", async () => {
    mockIsUserSignedIn.value = true;
    const event = createMockEvent({
      id: "tooltip-event-id",
      isSupportedByUser: false,
    });
    await render(TooltipMenuSearchResultEvent, {
      props: { event },
      global: { stubs },
    });

    const button = screen.getByTestId("i18n._global.support_event_aria_label");
    expect(button.textContent).toBe("i18n._global.support");

    await fireEvent.click(button);

    expect(mockCreateSupport).toHaveBeenCalledOnce();
    expect(mockDeleteSupport).not.toHaveBeenCalled();
  });

  it("removes support from an event the user already supports", async () => {
    mockIsUserSignedIn.value = true;
    const event = createMockEvent({
      id: "tooltip-event-id",
      isSupportedByUser: true,
    });
    await render(TooltipMenuSearchResultEvent, {
      props: { event },
      global: { stubs },
    });

    const button = screen.getByTestId(
      "i18n.components.tooltip_menu_search_result_event.remove_support_aria_label"
    );
    expect(button.textContent).toBe(
      "i18n.components.tooltip.menu_search_result._global.remove_support"
    );

    await fireEvent.click(button);

    expect(mockDeleteSupport).toHaveBeenCalledOnce();
    expect(mockCreateSupport).not.toHaveBeenCalled();
  });
});
