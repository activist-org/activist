// SPDX-License-Identifier: AGPL-3.0-or-later
/** Matches the catalog rows against the tests that claim them. */

import { CATEGORIES, ID_PREFIXES } from "../catalog/index.mjs";
import { legend } from "../report/legend.mjs";

function explainUnknownTag(id, test) {
  const [prefix, category] = id.split("-");
  const where = `Tag @${id} on "${test.title}" (${test.file})`;
  if (!ID_PREFIXES[prefix]) {
    return `${where}: "${prefix}" is not an area.\n\n${legend()}`;
  }
  if (!CATEGORIES[category]) {
    return `${where}: "${category}" is not a kind of test.\n\n${legend()}`;
  }
  return `${where} has no catalog row. Fix the tag, or add the scenario with:\n  yarn test:e2e:coverage --new ${prefix}-${category} "<what the test proves>"\nand use the tag it prints.`;
}

/** One entry per title and file: specs repeat a title once per role or viewport. */
function distinct(tests) {
  const seen = new Set();
  return tests.filter((t) => {
    const key = `${t.file}\n${t.title}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function pct(covered, required) {
  return required ? Math.round((covered / required) * 100) : 0;
}

/** Counts the required rows in a list by status. */
function tally(rows) {
  const required = rows.filter((row) => row.required);
  const count = (status) =>
    required.filter((row) => row.status === status).length;
  const covered = count("covered");
  return {
    required: required.length,
    covered,
    partial: count("partial"),
    missing: count("missing"),
    deferred: rows.length - required.length,
    pct: pct(covered, required.length),
  };
}

/**
 * Marks each catalog row:
 *
 *   covered  a test that runs carries the row's id
 *   partial  every test that carries it is skip/fixme
 *   missing  no test carries it
 */
export function score(scenarios, tests) {
  const known = new Set(scenarios.map((row) => row.id));
  const unknown = tests.flatMap((t) =>
    t.ids.filter((id) => !known.has(id)).map((id) => explainUnknownTag(id, t))
  );
  // A tag with no catalog row is almost always a typo, and would count for nothing.
  if (unknown.length > 0) throw new Error(unknown.join("\n\n"));

  const rows = scenarios.map((row) => {
    const [prefix, category] = row.id.split("-");
    const claimedBy = tests.filter((t) => t.ids.includes(row.id));
    const running = claimedBy.filter((t) => !t.skipped);
    let status = "missing";
    if (running.length > 0) status = "covered";
    else if (claimedBy.length > 0) status = "partial";
    return {
      ...row,
      prefix,
      category,
      status,
      tests: distinct(running.length > 0 ? running : claimedBy),
    };
  });

  const group = (key, names) =>
    Object.entries(names)
      .map(([code, name]) => {
        const inGroup = rows.filter((row) => row[key] === code);
        return { code, name, rows: inGroup, ...tally(inGroup) };
      })
      .filter((entry) => entry.rows.length > 0);

  return {
    rows,
    ...tally(rows),
    areas: group("prefix", ID_PREFIXES),
    categories: group("category", CATEGORIES),
    specFiles: new Set(tests.map((t) => t.file)).size,
    testCount: tests.length,
    skippedCount: tests.filter((t) => t.skipped).length,
  };
}
