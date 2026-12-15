// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Reads every `test()` in the spec files, with the catalog ids it is tagged with.
 * Static analysis only: it never starts a browser.
 */

import { readFileSync, readdirSync } from "fs";
import { join } from "path";

import { SPECS_DIR } from "../utils/paths.mjs";

const TEST_RE = /\btest(?:\.(skip|fixme|only))?\s*\(\s*(['"`])([\s\S]*?)\2/g;
const SCENARIO_TAG_RE = /@([A-Z]+-[A-Z0-9]+-\d+)\b/g;

/** Catalog ids tagged in a `test()` options object, which sits between the title and the callback. */
function scenarioIds(afterTitle) {
  const end = afterTitle.search(/\basync\b|=>/);
  const options = end === -1 ? "" : afterTitle.slice(0, end);
  return [...options.matchAll(SCENARIO_TAG_RE)].map((m) => m[1]);
}

/** Every `test()` declared in the spec files, as `{ file, title, skipped, ids }`. */
export function readTests() {
  const specFiles = readdirSync(SPECS_DIR, { recursive: true })
    .filter((file) => file.endsWith(".spec.ts"))
    .sort();

  return specFiles.flatMap((file) => {
    const content = readFileSync(join(SPECS_DIR, file), "utf8");
    return [...content.matchAll(TEST_RE)].map((m) => ({
      // Forward slashes so the report reads the same on Windows.
      file: file.split("\\").join("/"),
      title: m[3].replace(/\s+/g, " ").trim(),
      skipped: m[1] === "skip" || m[1] === "fixme",
      ids: scenarioIds(content.slice(m.index + m[0].length).slice(0, 500)),
    }));
  });
}
