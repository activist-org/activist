// SPDX-License-Identifier: AGPL-3.0-or-later
/** Organization group subpages. */

import { c } from "./case.mjs";

const ROLES_IN_DEVELOPMENT =
  "Role-based UI on group pages is still in development.";

export const GROUP_SCENARIOS = [
  // MARK: Group about

  c("GA-DISP-01", "The group About page loads"),
  c("GA-CRUD-01", "An admin can edit the group About section"),
  c("GA-NAV-01", "A visitor can move between group sections"),
  c("GA-INT-01", "A visitor can share the group"),
  c("GA-INT-02", "An admin can add, edit and remove the group's social links"),
  c("GA-A11Y-01", "The group About page passes an accessibility scan"),
  c("GA-PERM-01", "Only admins see the edit buttons on the group About page", {
    required: false,
    reason: ROLES_IN_DEVELOPMENT,
  }),
  c("GA-VAL-01", "Editing About with invalid input shows an error"),

  // MARK: Group FAQ

  c("GF-DISP-01", "The group FAQ page loads and entries expand"),
  c("GF-CRUD-01", "An admin can add, edit and delete FAQ entries"),
  c(
    "GF-EMPTY-01",
    "With no FAQ, admins and visitors each see the right empty state"
  ),
  c(
    "GF-ERR-01",
    "A failed FAQ save or delete shows an error and keeps the user's work"
  ),
  c("GF-VAL-01", "The FAQ form shows errors for missing fields"),
  c("GF-A11Y-01", "The group FAQ page passes an accessibility scan"),
  c(
    "GF-INT-01",
    "An admin can reorder FAQ entries by dragging on desktop and mobile"
  ),
  c("GF-PERM-01", "Only admins see the add, edit and delete FAQ buttons", {
    required: false,
    reason: ROLES_IN_DEVELOPMENT,
  }),

  // MARK: Group resources

  c("GR-DISP-01", "The group resources page loads"),
  c("GR-CRUD-01", "An admin can add, edit and delete resources"),
  c(
    "GR-EMPTY-01",
    "With no resources, admins and visitors each see the right empty state"
  ),
  c(
    "GR-ERR-01",
    "A failed resource save or delete shows an error and keeps the user's work"
  ),
  c(
    "GR-VAL-01",
    "The resource form shows errors for missing fields and invalid links"
  ),
  c(
    "GR-INT-01",
    "An admin can reorder resources by dragging on desktop and mobile"
  ),
  c("GR-INT-02", "A visitor can share the group's resources"),
  c("GR-A11Y-01", "The group resources page passes an accessibility scan"),
  c("GR-PERM-01", "Only admins see the add, edit and delete resource buttons", {
    required: false,
    reason: ROLES_IN_DEVELOPMENT,
  }),

  // MARK: Group events

  c("GE-DISP-01", "The group events tab lists its events"),
  c("GE-INT-01", "The New event button opens the create-event window"),
  c("GE-A11Y-01", "The group events tab passes an accessibility scan"),
];
