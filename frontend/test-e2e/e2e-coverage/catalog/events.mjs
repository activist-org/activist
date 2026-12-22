// SPDX-License-Identifier: AGPL-3.0-or-later
/** Events catalog and event subpages. The create modal is in create-modals.mjs. */

import { c } from "./case.mjs";

export const EVENT_SCENARIOS = [
  // MARK: Events catalog

  c("E-DISP-01", "The events page loads and lists events"),
  c("E-DISP-02", "A visitor can open an event from the events page"),
  c("E-INT-01", "A visitor can switch between list, map and calendar views"),
  c("E-INT-02", "A visitor can filter events from the sidebar"),
  c("E-INT-04", "More events load while scrolling"),
  c("E-INT-05", "A visitor can filter events on mobile"),
  c(
    "E-EMPTY-01",
    "When the events list fails to load, an error and empty state show"
  ),
  c(
    "E-EMPTY-02",
    "A filter with no results shows the empty state, without an error"
  ),
  c(
    "E-EMPTY-03",
    "An empty events list shows the empty state, without an error"
  ),
  c("E-A11Y-01", "The events page passes an accessibility scan"),
  c("E-NAV-01", "The events search page opens"),

  // MARK: Event about

  c("EA-DISP-01", "The event About page loads and its text expands"),
  c("EA-CRUD-01", "An admin can edit the About and Get Involved sections"),
  c("EA-PERM-01", "Only admins see the edit buttons on the event About page"),
  c(
    "EA-PERM-02",
    "The member who created an event can edit its About and Get Involved text"
  ),
  c("EA-INT-01", "An admin can add, edit and remove social links"),
  c("EA-INT-02", "A visitor can open, close and download the event QR code"),
  c("EA-INT-03", "A visitor can share the event"),
  c("EA-ERR-01", "Not found, forbidden and server errors show an error page"),
  c("EA-ERR-02", "A failed About save shows an error and keeps the form open"),
  c("EA-A11Y-01", "The event About page passes an accessibility scan"),
  c("EA-NAV-01", "A visitor can move between event sections on desktop"),
  c("EA-VAL-01", "Editing About with invalid input shows an error"),

  // MARK: Event FAQ

  c("EF-DISP-01", "The event FAQ page loads and entries expand"),
  c("EF-VAL-01", "The FAQ form shows errors for missing fields"),
  c("EF-CRUD-01", "An admin can add, edit and delete FAQ entries"),
  c("EF-PERM-01", "Only admins see the add, edit and delete FAQ buttons"),
  c(
    "EF-EMPTY-01",
    "With no FAQ, admins and visitors each see the right empty state"
  ),
  c(
    "EF-ERR-01",
    "A failed FAQ save or delete shows an error and keeps the user's work"
  ),
  c(
    "EF-INT-02",
    "An admin can reorder FAQ entries with the keyboard; visitors cannot"
  ),
  c("EF-INT-03", "An admin can reorder FAQ entries by dragging on desktop"),
  c("EF-INT-04", "An admin can reorder FAQ entries by dragging on mobile"),
  c("EF-A11Y-01", "The event FAQ page passes an accessibility scan"),

  // MARK: Event resources

  c("ER-DISP-01", "The event resources page loads"),
  c("ER-CRUD-01", "An admin can add, edit and delete resources"),
  c("ER-PERM-01", "Only admins see the add, edit and delete resource buttons"),
  c(
    "ER-VAL-01",
    "The resource form shows errors for missing fields and invalid links"
  ),
  c(
    "ER-EMPTY-01",
    "With no resources, admins and visitors each see the right empty state"
  ),
  c(
    "ER-ERR-01",
    "A failed resource save or delete shows an error and keeps the user's work"
  ),
  c("ER-INT-02", "An admin can reorder resources by dragging on desktop"),
  c("ER-INT-03", "An admin can reorder resources by dragging on mobile"),
  c("ER-A11Y-01", "The event resources page passes an accessibility scan"),
];
