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
    submitButton: page.locator("#event-location-edit-submit"),
    onlineLinkField: page.locator("#form-item-onlineLocationLink"),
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
    countryField: root.locator("input#form-item-country"),
    countryOption: (name: string) =>
      page.getByRole("option", { name, exact: true }),
    cityField: root.locator("#form-item-city"),
    streetField: root.locator("#form-item-street"),
    searchButton: root.locator("#search-location-submit"),
    searchResult: (name: string) =>
      root.getByRole("radio", { name, exact: true }),
    closeButton: root.getByTestId("modal-close-button"),
  };
};
