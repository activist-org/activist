// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CardDetails from "../../../app/components/card/CardDetails.vue";
import { createMockEvent, createMockOrganization } from "../../mocks/factories";
import render from "../../render";

const { openModalSpy, modalNames } = vi.hoisted(() => ({
  openModalSpy: vi.fn(),
  modalNames: [] as string[],
}));

mockNuxtImport("useModalHandlers", () => (name: string) => {
  modalNames.push(name);
  return { openModal: openModalSpy, handleCloseModal: vi.fn() };
});
mockNuxtImport("useLinkURL", async () => {
  const { ref } = await import("vue");
  return () => ({ linkUrl: ref("/events/event-1/about") });
});

const stubs = {
  IconEdit: {
    template: '<button data-testid="icon-edit" @click="$emit(\'click\')" />',
  },
  ModalQRCodeBtn: { template: "<div />" },
  MetaTagOrganization: { template: "<div />" },
  MetaTagLocation: { template: "<div />" },
  MetaTagDates: { template: "<div />" },
  Icon: { template: "<span />" },
};

const event = createMockEvent({
  id: "event-1",
  orgs: [createMockOrganization({ name: "Greenpeace" })],
  times: [],
});

beforeEach(() => {
  vi.clearAllMocks();
  modalNames.length = 0;
});

describe("CardDetails", () => {
  it("opens the details modal with the event id when the edit icon is clicked", async () => {
    await render(CardDetails, { props: { event }, global: { stubs } });

    expect(modalNames).toContain("ModalDetailsEvent");
    expect(modalNames).not.toContain("ModalTextEvent");

    await fireEvent.click(screen.getByTestId("icon-edit"));

    expect(openModalSpy).toHaveBeenCalledWith({ entityId: "event-1" });
  });

  it("exposes a card-details test id on the root", async () => {
    const { container } = await render(CardDetails, {
      props: { event },
      global: { stubs },
    });

    expect(
      container.querySelector('[data-testid="card-details"]')
    ).not.toBeNull();
  });
});
