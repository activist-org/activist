// SPDX-License-Identifier: AGPL-3.0-or-later
import { fireEvent } from "@testing-library/vue";
import { createPinia, setActivePinia } from "pinia";
import { describe, expect, it, vi } from "vitest";

import ModalQRCodeBtn from "../../../../app/components/modal/qr-code/ModalQRCodeBtn.vue";
import { useModals } from "../../../../app/stores/modals";
import render from "../../../render";

describe("ModalQRCodeBtn", () => {
  it("opens from a keyboard-activated meta-tag button", async () => {
    setActivePinia(createPinia());
    const modalStore = useModals();
    const openModal = vi.spyOn(modalStore, "openModal");
    const { getByRole } = await render(ModalQRCodeBtn, {
      props: {
        type: "meta-tag",
        reasonForSuggesting: "",
        firstParagraph: "",
        linkUrl: "https://activist.org",
      },
    });
    const trigger = getByRole("button");

    await fireEvent.keyDown(trigger, { key: " " });

    expect(openModal).toHaveBeenCalledWith(
      "ModalQRCode",
      undefined,
      undefined
    );
  });
});
