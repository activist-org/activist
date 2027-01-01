// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getEnglishText } from "#shared/utils/i18n";

import CardDetails from "../../../app/components/card/CardDetails.vue";
import { createMockEvent, createMockOrganization } from "../../mocks/factories";
import render from "../../render";

const { openModalSpy } = vi.hoisted(() => ({ openModalSpy: vi.fn() }));

mockNuxtImport("useModalHandlers", () => (name: string) => ({
  openModal: (props: unknown) => openModalSpy(name, props),
  handleCloseModal: vi.fn(),
}));
mockNuxtImport("useLinkURL", async () => {
  const { ref } = await import("vue");
  return () => ({ linkUrl: ref("/events/event-1/about") });
});

const stubs = {
  IconEdit: {
    template: "<button />",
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
});

describe("CardDetails", () => {
  it.each([
    ["Edit the event location", "ModalLocationEvent"],
    ["Edit the event schedule", "ModalScheduleEvent"],
  ])("%s opens %s for the event", async (iconName, modalName) => {
    await render(CardDetails, { props: { event }, global: { stubs } });

    await fireEvent.click(screen.getByRole("button", { name: iconName }));

    expect(openModalSpy).toHaveBeenCalledExactlyOnceWith(modalName, {
      entityId: "event-1",
    });
  });

  it("says when no location is set", async () => {
    await render(CardDetails, {
      props: {
        event: {
          ...event,
          onlineLocationLink: undefined,
          physicalLocation: undefined,
        },
      },
      global: { stubs },
    });

    expect(
      screen.getByText(
        getEnglishText("i18n.components.card_details.no_location")
      )
    ).toBeTruthy();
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
