// SPDX-License-Identifier: AGPL-3.0-or-later
/** Organizations catalog and organization subpages. */

import { c } from "./case.mjs";

export const ORGANIZATION_SCENARIOS = [
  // MARK: Organizations catalog

  c("O-DISP-01", "Orgs page loads"),
  c("O-INT-01", "Share org page"),
  c("O-EMPTY-01", "City filter empty / non-empty"),
  c("O-A11Y-01", "Orgs axe"),
  c("O-INT-02", "Topic / multi-filter sidebar"),
  c("O-INT-04", "Pagination / infinite scroll"),
  c("O-ERR-01", "API failure toast"),
  c("O-NAV-01", "/organizations/search page"),

  // MARK: Organization about

  c("OA-DISP-01", "About loads"),
  c("OA-CRUD-01", "Edit About"),
  c("OA-CRUD-02", "Image upload"),
  c("OA-INT-01", "Social links CRUD"),
  c("OA-INT-02", "QR via menu"),
  c("OA-A11Y-01", "About axe"),
  c("OA-NAV-01", "Section tabs desktop/mobile"),
  // Role-based UI on org and group surfaces is still in development, so the
  // PERM rows marked `required: false` stay in the catalog but out of the percentage.
  c("OA-PERM-01", "4-role edit matrix", { required: false }),
  c("OA-VAL-01", "Edit About shows errors for invalid fields"),

  // MARK: Organization FAQ

  c("OF-DISP-01", "FAQ loads"),
  c("OF-CRUD-01", "Full CRUD"),
  c("OF-ERR-01", "Server errors"),
  c("OF-INT-01", "DnD desktop/mobile"),
  c("OF-PERM-01", "4-role matrix", { required: false }),
  c("OF-EMPTY-01", "Empty states"),
  c("OF-INT-02", "Keyboard navigation"),

  // MARK: Organization resources

  c("OR-DISP-01", "Resources load"),
  c("OR-CRUD-01", "Full resource CRUD happy path"),
  c("OR-ERR-01", "Server errors"),
  c("OR-INT-01", "Share + DnD"),
  c("OR-PERM-01", "Permissions matrix", { required: false }),
  c("OR-EMPTY-01", "Empty states"),

  // MARK: Organization events

  c("OE-DISP-01", "Events tab loads"),
  c("OE-INT-01", "Navigate to event"),
  c("OE-INT-02", "Open create event modal"),
  c("OE-INT-03", "Subscribe downloads the calendar file"),
  c("OE-INT-04", "Pagination / infinite scroll"),

  // MARK: Organization groups list

  c("OG-DISP-01", "Groups tab loads"),
];
