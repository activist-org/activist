// SPDX-License-Identifier: AGPL-3.0-or-later
/** Organization group subpages. */

import { c } from "./case.mjs";

export const GROUP_SCENARIOS = [
  // MARK: Group about

  c("GA-DISP-01", "About loads"),
  c("GA-CRUD-01", "Edit About"),
  c("GA-NAV-01", "Group subpage navigation"),
  // Role-based UI on group surfaces is still in development, so the PERM
  // rows marked `required: false` stay in the catalog but out of the percentage.
  c("GA-PERM-01", "4-role edit matrix", { required: false }),
  c("GA-VAL-01", "Edit About shows errors for invalid fields"),

  // MARK: Group FAQ

  c("GF-DISP-01", "FAQ loads"),
  c("GF-CRUD-01", "Full FAQ management"),
  c("GF-EMPTY-01", "Empty states"),
  c("GF-ERR-01", "Server errors"),
  c("GF-VAL-01", "Form validation"),
  c("GF-INT-01", "DnD desktop/mobile"),
  c("GF-PERM-01", "4-role matrix", { required: false }),

  // MARK: Group resources

  c("GR-DISP-01", "Resources load"),
  c("GR-CRUD-01", "Full resource CRUD happy path"),
  c("GR-EMPTY-01", "Empty states"),
  c("GR-ERR-01", "Server errors"),
  c("GR-VAL-01", "Form validation"),
  c("GR-INT-01", "DnD desktop/mobile"),
  c("GR-PERM-01", "Permissions matrix", { required: false }),

  // MARK: Group events

  c("GE-DISP-01", "Events tab loads"),
];
