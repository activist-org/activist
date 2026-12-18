// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/**
 * The `--check` gate: compares with a base branch (`origin/main` by default)
 * and fails when a scenario that had a test there has none here.
 */

import { existsSync } from "fs";
import { join } from "path";
import { pathToFileURL } from "url";

import { readTests } from "../parsers/read-tests.mjs";
import { linesByArea } from "../report/terminal.mjs";
import { checkOutFrontendAt } from "../utils/git.mjs";
import { catalogDir } from "../utils/paths.mjs";
import { compareCoverage } from "./compare.mjs";

export const DEFAULT_BASE = "origin/main";

/** The base branch's catalog and tests, or null when it has no catalog yet. */
async function readBase(ref, reader) {
  const { frontendDir, cleanup } = checkOutFrontendAt(ref);
  try {
    const index = join(catalogDir(frontendDir), "index.mjs");
    if (!existsSync(index)) return null;
    const { SCENARIOS } = await import(pathToFileURL(index).href);
    return { scenarios: SCENARIOS, tests: readTests(frontendDir, reader) };
  } finally {
    cleanup();
  }
}

function claimedOnBase(base, id) {
  return base.tests
    .filter((t) => !t.skipped && t.ids.includes(id))
    .map((t) => `was claimed by "${t.title}" (${t.file})`);
}

/**
 * Prints the comparison and returns the exit code. `current` is
 * `{ scenarios, tests, result }` for this checkout.
 */
export async function checkAgainst(ref, current, reader) {
  const base = await readBase(ref, reader);
  if (!base) {
    console.log(
      `${ref} has no coverage catalog yet, so there is nothing to compare with.`
    );
    return 0;
  }

  const { lost, removed, gained } = compareCoverage(base, current);
  const notes = [];
  if (gained.length > 0) {
    notes.push(`Gained a test: ${gained.join(", ")}.`);
  }
  if (removed.length > 0) {
    notes.push(
      `Removed from the catalog: ${removed.join(", ")}. That is fine if the feature is gone.`
    );
  }

  if (lost.length === 0) {
    console.log(
      [`Compared with ${ref}: no scenario lost its test.`, ...notes].join("\n")
    );
    return 0;
  }

  const lostIds = new Set(lost);
  console.error(
    [
      `Compared with ${ref}, ${lost.length === 1 ? "this scenario" : `these ${lost.length} scenarios`} had a test there and ${lost.length === 1 ? "has" : "have"} none now:`,
      "",
      ...linesByArea(
        current.result,
        (row) => lostIds.has(row.id),
        (row) => claimedOnBase(base, row.id)
      ),
      "To fix it, put the tag back on a test that proves the scenario. If the feature was removed on purpose, delete its row from the catalog instead.",
      ...notes,
    ].join("\n")
  );
  return 1;
}
