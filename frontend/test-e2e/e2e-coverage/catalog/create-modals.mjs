// SPDX-License-Identifier: AGPL-3.0-or-later
/** The event, organization, and group create modals. */

import { c } from "./case.mjs";

export const CREATE_MODAL_SCENARIOS = [
  // MARK: Event create (modal)

  c(
    "EC-VAL-01",
    "Event creation shows errors for missing details, type and time"
  ),
  c("EC-VAL-02", "Event creation shows errors for a missing location"),
  c(
    "EC-NAV-01",
    "A user can move back and forth between event steps without losing input"
  ),
  c(
    "EC-INT-01",
    "The location search lists places to pick, or says none were found"
  ),
  c("EC-HAPPY-01", "A user can create an online or in-person event"),
  c("EC-A11Y-01", "Every step of event creation passes an accessibility scan"),
  c("EC-UI-01", "The create-event window opens and closes"),
  c("EC-UI-02", "Create another keeps the window open for a new event"),
  c("EC-ERR-01", "A failed event creation shows an error"),

  // MARK: Organization create (modal)

  c("OC-VAL-01", "Organization creation shows errors for missing fields"),
  c(
    "OC-NAV-01",
    "A user can move between organization steps without losing input"
  ),
  c("OC-UI-01", "The create-organization window opens and closes"),
  c("OC-ERR-01", "A failed organization creation shows an error"),
  c("OC-HAPPY-01", "A user can create an organization and lands on its page"),
  c(
    "OC-A11Y-01",
    "Every step of organization creation passes an accessibility scan"
  ),

  // MARK: Group create (modal)

  c("GC-VAL-01", "Group creation shows errors for missing fields"),
  c("GC-NAV-01", "A user can move between group steps without losing input"),
  c("GC-UI-01", "The create-group window opens and closes"),
  c("GC-ERR-01", "A failed group creation shows an error"),
  c("GC-HAPPY-01", "A user can create a group and lands on its page"),
  c("GC-A11Y-01", "Every step of group creation passes an accessibility scan"),
];
