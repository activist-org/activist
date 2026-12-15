// SPDX-License-Identifier: AGPL-3.0-or-later
/** Site-wide pages and behavior that is not tied to one entity. */

import { c } from "./case.mjs";

export const GLOBAL_SCENARIOS = [
  // MARK: Global search

  c("S-DISP-01", "Search page loads"),
  c("S-INT-01", "Query, results, navigate"),

  // MARK: Global groups catalog

  // Excluded on purpose by #1959: it mirrors the events and organizations catalogs.
  c("GG-DISP-01", "/groups catalog loads", { required: false }),

  // MARK: Contact

  c("C-DISP-01", "Contact page loads"),
  c("C-VAL-01", "Contact form validation"),

  // MARK: Route query / topics

  c("T-INT-01", "Topic(s) persist in events URL"),
  // /home mounts ComboboxTopics without a query handler, so topic
  // selection there never reaches the URL. Not testable until it is wired.
  c("T-INT-03", "Home topics URL persistence", { required: false }),
];
