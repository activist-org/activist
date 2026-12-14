// SPDX-License-Identifier: AGPL-3.0-or-later
/** The event, organization, and group create modals. */

import { c } from "./case.mjs";

export const CREATE_MODAL_SCENARIOS = [
  // MARK: Event create (modal)

  c("EC-VAL-01", "Form validation (details / time / orgs)"),
  c("EC-VAL-02", "Location step validation"),
  c("EC-HAPPY-01", "Complete create flow"),
  c("EC-A11Y-01", "Create modal axe"),
  c("EC-UI-01", "Open / close modal"),

  // MARK: Organization create (modal)

  c("OC-VAL-01", "Form validation"),
  c("OC-HAPPY-01", "Complete create flow"),
  c("OC-A11Y-01", "Create modal axe"),

  // MARK: Group create (modal)

  c("GC-VAL-01", "Form validation"),
  c("GC-HAPPY-01", "Complete create flow"),
  c("GC-A11Y-01", "Create modal axe"),
];
