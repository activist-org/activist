// SPDX-License-Identifier: AGPL-3.0-or-later
/** Events catalog and event subpages. The create modal is in create-modals.mjs. */

import { c } from "./case.mjs";

export const EVENT_SCENARIOS = [
  // MARK: Events catalog

  c("E-DISP-01", "Events page loads"),
  c("E-DISP-02", "Navigate to event about"),
  c("E-INT-01", "View types: list / map / calendar"),
  c("E-INT-02", "Sidebar filters"),
  c("E-INT-04", "Pagination / infinite scroll"),
  c("E-INT-05", "Sidebar filters on mobile"),
  c("E-EMPTY-01", "API failure empty catalog"),
  c("E-EMPTY-02", "Filtered query empty / non-empty"),
  c("E-A11Y-01", "Events list axe"),
  c("E-NAV-01", "/events/search page"),

  // MARK: Event about

  c("EA-DISP-01", "About page loads"),
  c("EA-CRUD-01", "Edit About / Get Involved"),
  c("EA-PERM-01", "4-role edit icon matrix"),
  c("EA-INT-01", "Social links CRUD"),
  c("EA-INT-02", "QR open/close/download"),
  c("EA-INT-03", "Share event page"),
  c("EA-ERR-01", "404 / 403 / 500"),
  c("EA-A11Y-01", "About axe"),
  c("EA-NAV-01", "Desktop section tabs"),
  c("EA-VAL-01", "Edit About shows errors for invalid fields"),

  // MARK: Event FAQ

  c("EF-DISP-01", "FAQ page loads"),
  c("EF-CRUD-01", "Full FAQ CRUD happy path"),
  c("EF-PERM-01", "4-role new/edit/delete visibility"),
  c("EF-EMPTY-01", "Admin / non-admin empty states"),
  c("EF-ERR-01", "Create 500, delete 403, rate limit"),
  c("EF-INT-02", "Keyboard focus + arrow reorder"),
  c("EF-INT-03", "Drag reorder (desktop)"),
  c("EF-INT-04", "Drag reorder (mobile)"),
  c("EF-A11Y-01", "FAQ axe"),

  // MARK: Event resources

  c("ER-DISP-01", "Resources page loads"),
  c("ER-CRUD-01", "Full resource CRUD happy path"),
  c("ER-PERM-01", "4-role button visibility"),
  c("ER-EMPTY-01", "Admin / non-admin empty states"),
  c("ER-ERR-01", "Create 500, delete 403, rate limit"),
  c("ER-INT-02", "Drag reorder desktop"),
  c("ER-INT-03", "Drag reorder mobile"),
  c("ER-A11Y-01", "Resources axe"),
];
