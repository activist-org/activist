// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/** After `--new`, points to the spec files where tests for that area already live. */

import { readTests } from "../parsers/spec-tests.mjs";

const MAX_SUGGESTIONS = 3;

/** Spec files with tests tagged by ids matching `idPattern`, most tagged first. */
function specFilesTagged(tests, idPattern) {
  const counts = new Map();
  for (const t of tests) {
    if (t.ids.some((id) => idPattern.test(id))) {
      counts.set(t.file, (counts.get(t.file) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([file]) => file);
}

export function suggestSpecFiles(prefix, category) {
  const tests = readTests();
  const sameKind = specFilesTagged(
    tests,
    new RegExp(`^${prefix}-${category}-`)
  );
  const files = sameKind.length
    ? sameKind
    : specFilesTagged(tests, new RegExp(`^${prefix}-`));
  if (files.length === 0) return;
  const list = files
    .slice(0, MAX_SUGGESTIONS)
    .map((file) => `  test-e2e/specs/${file}`)
    .join("\n");
  console.log(
    `\n${sameKind.length ? "Similar tests" : "Tests for this area"} already live in:\n${list}`
  );
}
