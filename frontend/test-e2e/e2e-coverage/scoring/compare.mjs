// SPDX-License-Identifier: AGPL-3.0-or-later
/** Compares which scenarios have a test on two branches. */

/** Ids of catalog rows that at least one running test is tagged with. */
function coveredIds(scenarios, tests) {
  const tagged = new Set(tests.filter((t) => !t.skipped).flatMap((t) => t.ids));
  return new Set(scenarios.map((row) => row.id).filter((id) => tagged.has(id)));
}

/**
 * `base` and `current` are `{ scenarios, tests }`. Returns the ids that:
 *
 *   lost     had a test on the base, are still listed, and have none now
 *   removed  had a test on the base and were deleted from the catalog
 *   gained   have a test now and had none on the base
 */
export function compareCoverage(base, current) {
  const before = coveredIds(base.scenarios, base.tests);
  const after = coveredIds(current.scenarios, current.tests);
  const listed = new Set(current.scenarios.map((row) => row.id));
  return {
    lost: [...before].filter((id) => listed.has(id) && !after.has(id)),
    removed: [...before].filter((id) => !listed.has(id)),
    gained: [...after].filter((id) => !before.has(id)),
  };
}
