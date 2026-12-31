// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Page } from "@playwright/test";

import { getEnglishText } from "#shared/utils/i18n";

export const newEventScheduleModal = (page: Page) => {
  const root = page.getByTestId("modal-ModalScheduleEvent");
  const dayLabel = getEnglishText("i18n.components.form_event_schedule.day");
  const scheduleRow = (idx: number) =>
    root.getByRole("group", {
      name: dayLabel.replace("{day}", String(idx + 1)),
      exact: true,
    });

  return {
    root,
    heading: root.getByRole("heading", {
      name: getEnglishText(
        "i18n.components.modal_schedule_event.edit_event_schedule"
      ),
    }),
    submitButton: root.getByRole("button", {
      name: getEnglishText(
        "i18n.components.modal_schedule_event.update_schedule"
      ),
    }),
    closeButton: root.getByTestId("modal-close-button"),
    scheduleRows: root.getByRole("group", {
      name: new RegExp(`^${dayLabel.replace("{day}", "\\d+")}$`),
    }),
    addDayButton: root.getByRole("button", {
      name: new RegExp(
        getEnglishText(
          "i18n.components.form_event_schedule.add_day_aria_label"
        ),
        "i"
      ),
    }),
    allDayCheckbox: (idx: number) =>
      scheduleRow(idx).getByRole("checkbox", {
        name: getEnglishText("i18n.components.form_event_schedule.all_day"),
      }),
    removeRowButton: (idx: number) =>
      scheduleRow(idx).getByRole("button", {
        name: getEnglishText("i18n.components.icon_delete.aria_label_alt_text"),
      }),
    scheduleStartField: (idx: number) =>
      scheduleRow(idx).getByRole("group", {
        name: getEnglishText("i18n.components.form_event_schedule.starts"),
      }),
    overlapError: root.getByText(
      getEnglishText("i18n.components.form_event_schedule.overlapping_times")
    ),
  };
};
