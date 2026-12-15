// SPDX-License-Identifier: AGPL-3.0-or-later
/** Organizations catalog and organization subpages. */

import { c } from "./case.mjs";

const ROLES_IN_DEVELOPMENT =
  "Role-based UI on organization pages is still in development.";

export const ORGANIZATION_SCENARIOS = [
  // MARK: Organizations catalog

  c("O-DISP-01", "The organizations page loads"),
  c(
    "O-DISP-02",
    "A visitor can open an organization from the organizations page"
  ),
  c("O-INT-01", "A visitor can share the organizations page"),
  c(
    "O-EMPTY-01",
    "A city filter with no results shows the empty state, without an error"
  ),
  c(
    "O-EMPTY-02",
    "An empty organizations list shows the empty state, without an error"
  ),
  c("O-A11Y-01", "The organizations page passes an accessibility scan"),
  c("O-INT-02", "A visitor can filter organizations by topic"),
  c("O-INT-04", "More organizations load while scrolling"),
  c(
    "O-INT-05",
    "A visitor can filter organizations by city, and the filter survives a reload"
  ),
  c("O-ERR-01", "When the organizations list fails to load, an error shows"),
  c("O-NAV-01", "The organizations search page opens"),

  // MARK: Organization about

  c("OA-DISP-01", "The organization About page loads"),
  c("OA-CRUD-01", "An admin can edit the About section"),
  c("OA-CRUD-02", "An admin can upload, replace and remove images"),
  c("OA-INT-01", "An admin can add, edit and remove social links"),
  c("OA-INT-02", "A visitor can open the QR code from the Share menu"),
  c("OA-INT-03", "A visitor can share the organization"),
  c(
    "OA-UI-01",
    "On mobile, the logo shows on organization pages and its edit shortcut opens the upload window"
  ),
  c("OA-A11Y-01", "The organization About page passes an accessibility scan"),
  c(
    "OA-NAV-01",
    "A visitor can move between organization sections on desktop and mobile"
  ),
  c(
    "OA-PERM-01",
    "Only admins see the edit buttons on the organization About page",
    {
      required: false,
      reason: ROLES_IN_DEVELOPMENT,
    }
  ),
  c("OA-VAL-01", "Editing About with invalid input shows an error"),

  // MARK: Organization FAQ

  c("OF-DISP-01", "The organization FAQ page loads and entries expand"),
  c("OF-CRUD-01", "An admin can add, edit and delete FAQ entries"),
  c(
    "OF-ERR-01",
    "A failed FAQ save or delete shows an error and keeps the user's work"
  ),
  c(
    "OF-INT-01",
    "An admin can reorder FAQ entries by dragging on desktop and mobile"
  ),
  c("OF-PERM-01", "Only admins see the add, edit and delete FAQ buttons", {
    required: false,
    reason: ROLES_IN_DEVELOPMENT,
  }),
  c(
    "OF-EMPTY-01",
    "With no FAQ, admins and visitors each see the right empty state"
  ),
  c("OF-INT-02", "An admin can reorder FAQ entries with the keyboard"),
  c("OF-VAL-01", "The FAQ form shows errors for missing fields"),
  c("OF-A11Y-01", "The organization FAQ page passes an accessibility scan"),

  // MARK: Organization resources

  c("OR-DISP-01", "The organization resources page loads"),
  c("OR-CRUD-01", "An admin can add, edit and delete resources"),
  c(
    "OR-ERR-01",
    "A failed resource save or delete shows an error and keeps the user's work"
  ),
  c(
    "OR-INT-01",
    "A visitor can share resources, and an admin can reorder them by dragging"
  ),
  c("OR-PERM-01", "Only admins see the add, edit and delete resource buttons", {
    required: false,
    reason: ROLES_IN_DEVELOPMENT,
  }),
  c(
    "OR-EMPTY-01",
    "With no resources, admins and visitors each see the right empty state"
  ),
  c(
    "OR-VAL-01",
    "The resource form shows errors for missing fields and invalid links"
  ),
  c(
    "OR-A11Y-01",
    "The organization resources page passes an accessibility scan"
  ),

  // MARK: Organization events

  c("OE-DISP-01", "The organization events tab lists its events"),
  c(
    "OE-INT-01",
    "A visitor can open an event from the organization events tab"
  ),
  c("OE-INT-02", "The New event button opens the create-event window"),
  c(
    "OE-INT-03",
    "Subscribe downloads the organization's events as a calendar file"
  ),
  c("OE-INT-04", "More organization events load while scrolling"),
  c(
    "OE-INT-05",
    "A visitor can share an event from the organization events tab"
  ),
  c("OE-A11Y-01", "The organization events tab passes an accessibility scan"),

  // MARK: Organization groups list

  c("OG-DISP-01", "The organization groups tab lists its groups"),
  c("OG-INT-01", "A visitor can open a group from the organization groups tab"),
  c("OG-INT-02", "The New group button opens the create-group window"),
  c("OG-INT-03", "A visitor can share the organization's groups"),
  c("OG-A11Y-01", "The organization groups tab passes an accessibility scan"),
];
