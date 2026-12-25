// SPDX-License-Identifier: AGPL-3.0-or-later
import type { Page } from "@playwright/test";

import { getEnglishText } from "#shared/utils/i18n";

export const newEventLocationModal = (page: Page) => {
  const root = page.getByTestId("modal-ModalLocationEvent");

  return {
    root,
    heading: root.getByRole("heading", {
      name: getEnglishText(
        "i18n.components.modal_location_event.edit_event_location"
      ),
    }),
    submitButton: root.getByRole("button", {
      name: getEnglishText(
        "i18n.components.modal_location_event.update_location"
      ),
    }),
    onlineLinkField: root.getByRole("textbox", {
      name: getEnglishText("i18n.components.modal_location_event.online_link"),
    }),
    onlineLocationTypeOption: root.getByRole("radio", {
      name: getEnglishText(
        "i18n.components._global.location_type_online_aria_label"
      ),
    }),
    physicalLocationTypeOption: root.getByRole("radio", {
      name: getEnglishText(
        "i18n.components._global.location_type_physical_aria_label"
      ),
    }),
    countryField: root.getByRole("textbox", {
      name: getEnglishText("i18n._global.country"),
    }),
    countryOption: (name: string) =>
      page.getByRole("option", { name, exact: true }),
    cityField: root.getByRole("textbox", {
      name: getEnglishText("i18n.components._global.city"),
    }),
    streetField: root.getByRole("textbox", {
      name: getEnglishText(
        "i18n.components.form_search_location.street_house_number"
      ),
    }),
    searchButton: root.getByRole("button", {
      name: getEnglishText(
        "i18n.components.form_search_location.search_location"
      ),
    }),
    searchResult: (name: string) =>
      root.getByRole("radio", { name, exact: true }),
    closeButton: root.getByTestId("modal-close-button"),
  };
};
