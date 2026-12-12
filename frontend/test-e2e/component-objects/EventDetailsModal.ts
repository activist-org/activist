// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Page } from "@playwright/test";

import { getEnglishText } from "#shared/utils/i18n";

export const newEventDetailsModal = (page: Page) => {
  const root = page.getByTestId("modal-ModalDetailsEvent");

  return {
    root,
    heading: root.getByRole("heading", {
      name: getEnglishText(
        "i18n.components.modal_details_event.edit_event_details"
      ),
    }),
    form: page.locator("#event-details-edit"),
    submitButton: page.locator("#event-details-edit-submit"),
    onlineLinkField: page.locator("#form-item-onlineLocationLink"),
    onlineLocationTypeOption: root.getByRole("radio", {
      name: getEnglishText(
        "i18n.components._global.location_type_online_aria_label"
      ),
    }),
    closeButton: root.getByTestId("modal-close-button"),
    scheduleRows: root.locator('li[data-testid^="event-time-"]'),
    addDayButton: root.getByRole("button", {
      name: new RegExp(
        getEnglishText(
          "i18n.components.modal_details_event.add_day_aria_label"
        ),
        "i"
      ),
    }),
    allDayCheckbox: (idx: number) =>
      root.locator(`input[data-testid="event-time-all-day-${idx}"]`),
    scheduleStartField: (idx: number) =>
      root.locator(`[id="form-item-times.${idx}.start"]`),
    overlapError: root.getByText(
      getEnglishText("i18n.components.modal_details_event.overlapping_times")
    ),
  };
};
