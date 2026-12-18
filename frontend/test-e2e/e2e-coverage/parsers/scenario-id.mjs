// SPDX-License-Identifier: AGPL-3.0-or-later
/** Recognizes catalog ids among a test's tags, such as `@EF-PERM-01`. */

const SCENARIO_ID = /^@?([A-Z]+-[A-Z0-9]+-\d+)$/;
const SCENARIO_TAG_IN_TEXT = /@([A-Z]+-[A-Z0-9]+-\d+)\b/g;

/** Catalog ids among a list of tags; other tags such as `@desktop` are ignored. */
export function scenarioIdsFromTags(tags) {
  return tags.flatMap((tag) => {
    const match = SCENARIO_ID.exec(tag);
    return match ? [match[1]] : [];
  });
}

/** Catalog ids written as `@ID` tags anywhere in a piece of source code. */
export function scenarioIdsIn(text) {
  return [...text.matchAll(SCENARIO_TAG_IN_TEXT)].map((m) => m[1]);
}
