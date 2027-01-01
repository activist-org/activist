// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import CardAboutEvent from "../../../../app/components/card/about/CardAboutEvent.vue";
import { getEnglishText } from "../../../../shared/utils/i18n";
import { createMockEvent } from "../../../mocks/factories";
import render from "../../../render";

const editLabel = getEnglishText(
  "i18n.components.icon_edit.aria_label_alt_text"
);

const { openModalSpy } = vi.hoisted(() => ({ openModalSpy: vi.fn() }));

mockNuxtImport("useModalHandlers", () => (name: string) => ({
  openModal: (props: unknown) => openModalSpy(name, props),
}));
mockNuxtImport("useUser", async () => {
  const { ref } = await import("vue");
  return () => ({ isUserSignedIn: ref(true), canEdit: () => true });
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("CardAboutEvent", () => {
  it("hides the edit button until the event has loaded", async () => {
    await render(CardAboutEvent, { props: { event: undefined } });

    expect(screen.queryByRole("button", { name: editLabel })).toBeNull();
  });

  it("opens ModalTextEvent for the loaded event", async () => {
    await render(CardAboutEvent, {
      props: { event: createMockEvent({ id: "event-1" }) },
    });

    await fireEvent.click(screen.getByRole("button", { name: editLabel }));

    expect(openModalSpy).toHaveBeenCalledExactlyOnceWith("ModalTextEvent", {
      entityId: "event-1",
    });
  });
});
