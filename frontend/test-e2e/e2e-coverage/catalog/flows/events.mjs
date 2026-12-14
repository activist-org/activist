// SPDX-License-Identifier: AGPL-3.0-or-later
/** Events catalog and event subpages. The create modal is in create-modals.mjs. */

import { c } from "../case.mjs";

export const EVENT_FLOWS = [
  {
    id: "F09",
    name: "Events catalog",
    cases: [
      c("E-DISP-01", "Events page loads", "events-home-page"),
      c("E-DISP-02", "Navigate to event about", "events-home-page"),
      c("E-INT-01", "View types: list / map / calendar", "events-filter"),
      c("E-INT-02", "Sidebar filters", "events-filter"),
      c("E-INT-04", "Pagination / infinite scroll", "events-pagination"),
      c("E-EMPTY-01", "API failure empty catalog", "events-list-api-errors"),
      c(
        "E-EMPTY-02",
        "Filtered query empty / non-empty",
        "events-list-empty-filtered"
      ),
      c("E-A11Y-01", "Events list axe", "events-home-page", {
        title: "accessib",
      }),
      c("E-NAV-01", "/events/search page", "events/search"),
    ],
  },
  {
    id: "F10",
    name: "Event about",
    cases: [
      c("EA-DISP-01", "About page loads", "event-about"),
      c("EA-CRUD-01", "Edit About / Get Involved", "event-about-content"),
      c("EA-PERM-01", "4-role edit icon matrix", "event-about-permissions"),
      c("EA-INT-01", "Social links CRUD", "event-about-social-links"),
      c("EA-INT-02", "QR open/close/download", "event-about-qr-code"),
      c("EA-INT-03", "Share event page", "event-about-accessibility"),
      c("EA-ERR-01", "404 / 403 / 500", "event-about-api-errors"),
      c("EA-A11Y-01", "About axe", "event-about-accessibility"),
      c("EA-NAV-01", "Desktop section tabs", "desktop/events/event-about"),
    ],
  },
  {
    id: "F11",
    name: "Event FAQ",
    cases: [
      c("EF-DISP-01", "FAQ page loads", "event-faq-page"),
      c("EF-CRUD-01", "Full FAQ CRUD happy path", "event-faq-page", {
        title: "CREATE|UPDATE|DELETE|manage FAQ",
      }),
      c(
        "EF-PERM-01",
        "4-role new/edit/delete visibility",
        "event-faq-permissions"
      ),
      c(
        "EF-EMPTY-01",
        "Admin / non-admin empty states",
        "event-faq-empty-states"
      ),
      c(
        "EF-ERR-01",
        "Create 500, delete 403, rate limit",
        "event-faq-server-errors"
      ),
      c(
        "EF-INT-02",
        "Keyboard focus + arrow reorder",
        "faq-keyboard-navigation"
      ),
      c("EF-INT-03", "Drag reorder (desktop)", "desktop/events/event-faq", {
        title: "drag|reorder",
      }),
      c("EF-INT-04", "Drag reorder (mobile)", "mobile/events/event-faq", {
        title: "drag|reorder",
      }),
      c("EF-A11Y-01", "FAQ axe", "event-faq-page", {
        title: "accessib",
      }),
    ],
  },
  {
    id: "F12",
    name: "Event resources",
    cases: [
      c("ER-DISP-01", "Resources page loads", "event-resources-page"),
      // One row for one spec: the "manage resources" test walks create, update
      // and delete, so the server-error specs cannot stand in for it.
      c("ER-CRUD-01", "Full resource CRUD happy path", "event-resources-page", {
        title: "manage resources",
      }),
      c(
        "ER-PERM-01",
        "4-role button visibility",
        "event-resources-permissions"
      ),
      c(
        "ER-EMPTY-01",
        "Admin / non-admin empty states",
        "event-resources-empty-states"
      ),
      c(
        "ER-ERR-01",
        "Create 500, delete 403, rate limit",
        "event-resources-server-errors"
      ),
      c("ER-INT-02", "Drag reorder desktop", "desktop/events/event-resources", {
        title: "drag|reorder",
      }),
      c("ER-INT-03", "Drag reorder mobile", "mobile/events/event-resources", {
        title: "drag|reorder",
      }),
      c("ER-A11Y-01", "Resources axe", "event-resources-page", {
        title: "accessib",
      }),
    ],
  },
];
