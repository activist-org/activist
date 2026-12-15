// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Fallback reader for when Playwright is not installed: scans the spec files
 * as text. It only sees tags in a `test()` options object, not tags set on
 * `test.describe`, so install dependencies for exact results.
 */

import { readFileSync, readdirSync } from "fs";
import { join } from "path";

import { specsDir } from "../utils/paths.mjs";
import { scenarioIdsIn } from "./scenario-id.mjs";

const TEST_RE = /\btest(?:\.(skip|fixme|only))?\s*\(\s*(['"`])([\s\S]*?)\2/g;

/** The options object sits between a test's title and its callback. */
function optionsAfterTitle(afterTitle) {
  const end = afterTitle.search(/\basync\b|=>/);
  return end === -1 ? "" : afterTitle.slice(0, end);
}

/** Every `test()` in the spec files, as `{ file, title, skipped, ids }`. */
export function readTestsFromSource(frontendDir) {
  const dir = specsDir(frontendDir);
  const specFiles = readdirSync(dir, { recursive: true })
    .filter((file) => file.endsWith(".spec.ts"))
    .sort();

  return specFiles.flatMap((file) => {
    const content = readFileSync(join(dir, file), "utf8");
    return [...content.matchAll(TEST_RE)].map((m) => ({
      // Forward slashes so the report reads the same on Windows.
      file: file.split("\\").join("/"),
      title: m[3].replace(/\s+/g, " ").trim(),
      skipped: m[1] === "skip" || m[1] === "fixme",
      ids: scenarioIdsIn(
        optionsAfterTitle(content.slice(m.index + m[0].length).slice(0, 500))
      ),
    }));
  });
}
