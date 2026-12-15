// SPDX-License-Identifier: AGPL-3.0-or-later
/** Site-wide pages and behavior that is not tied to one entity. */

import { c } from "./case.mjs";

export const GLOBAL_SCENARIOS = [
  // MARK: Global search

  c("S-DISP-01", "The search page loads"),
  c("S-INT-01", "A visitor can search, see results and open one"),

  // MARK: Global groups catalog

  c("GG-DISP-01", "The groups catalog loads", {
    required: false,
    reason:
      "Excluded on purpose by #1959: it mirrors the events and organizations catalogs.",
  }),

  // MARK: Contact

  c("C-DISP-01", "The contact page loads"),
  c("C-VAL-01", "The contact form shows errors for missing or invalid input"),

  // MARK: Route query / topics

  c("T-INT-01", "Selected topics stay in the events page URL"),
  c("T-INT-03", "Selected topics stay in the home page URL", {
    required: false,
    reason:
      "/home mounts ComboboxTopics without a query handler, so topics never reach the URL.",
  }),
];
