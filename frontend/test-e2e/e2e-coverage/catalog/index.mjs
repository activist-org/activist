// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * The required E2E scenarios, scored by `../scoring/score.mjs`.
 *
 * To add a behavior, add one `c(...)` row to the matching file in this folder.
 * See FRONTEND_TESTING.md (Checking E2E coverage) for a walkthrough.
 */

import { CATEGORIES } from "./categories.mjs";
import { CREATE_MODAL_SCENARIOS } from "./create-modals.mjs";
import { EVENT_SCENARIOS } from "./events.mjs";
import { GLOBAL_SCENARIOS } from "./global.mjs";
import { GROUP_SCENARIOS } from "./groups.mjs";
import { ID_PREFIXES } from "./id-prefixes.mjs";
import { LANDING_AUTH_SCENARIOS } from "./landing-auth.mjs";
import { ORGANIZATION_SCENARIOS } from "./organizations.mjs";

export { CATEGORIES, ID_PREFIXES };

export const SCENARIOS = [
  ...LANDING_AUTH_SCENARIOS,
  ...EVENT_SCENARIOS,
  ...CREATE_MODAL_SCENARIOS,
  ...ORGANIZATION_SCENARIOS,
  ...GROUP_SCENARIOS,
  ...GLOBAL_SCENARIOS,
];

// A mistyped or reused id would silently skew the totals, so fail on load.
const seen = new Set();
for (const { id } of SCENARIOS) {
  const [prefix, category] = id.split("-");
  if (!ID_PREFIXES[prefix] || !CATEGORIES[category]) {
    throw new Error(
      `Catalog id "${id}" must be PREFIX-CATEGORY-NN, see id-prefixes.mjs and categories.mjs.`
    );
  }
  if (seen.has(id)) throw new Error(`Catalog id "${id}" is used twice.`);
  seen.add(id);
}

// A deferred row without a reason gives the next reader nothing to act on.
const unexplained = SCENARIOS.filter((row) => !row.required && !row.reason);
if (unexplained.length > 0) {
  throw new Error(
    `Deferred rows need a reason, for example { required: false, reason: "The page is still a stub" }: ${unexplained.map((row) => row.id).join(", ")}.`
  );
}
