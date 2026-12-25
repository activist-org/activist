// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Page } from "@playwright/test";

import { getEnglishText } from "#shared/utils/i18n";

export const newEventScheduleModal = (page: Page) => {
  const root = page.getByTestId("modal-ModalScheduleEvent");

  return {
    root,
    heading: root.getByRole("heading", {
      name: getEnglishText(
        "i18n.components.modal_schedule_event.edit_event_schedule"
      ),
    }),
    submitButton: page.locator("#event-schedule-edit-submit"),
    closeButton: root.getByTestId("modal-close-button"),
    scheduleRows: root.locator('li[data-testid^="event-time-"]'),
    addDayButton: root.getByRole("button", {
      name: new RegExp(
        getEnglishText(
          "i18n.components.modal_schedule_event.add_day_aria_label"
        ),
        "i"
      ),
    }),
    allDayCheckbox: (idx: number) =>
      root.locator(`input[data-testid="event-time-all-day-${idx}"]`),
    removeRowButton: (idx: number) =>
      root.getByTestId(`event-time-remove-${idx}`),
    scheduleStartField: (idx: number) =>
      root.locator(`[id="form-item-times.${idx}.start"]`),
    overlapError: root.getByText(
      getEnglishText("i18n.components.modal_schedule_event.overlapping_times")
    ),
  };
};
