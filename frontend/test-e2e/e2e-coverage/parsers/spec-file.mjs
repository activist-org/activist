// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Input: `test-e2e/specs/**.spec.ts`. Output: one record per spec file with its
 * `test()` titles, so the catalog can be matched without running Playwright.
 */

import { readFileSync } from "fs";

import { posixRel, walkFiles } from "../utils/fs-walk.mjs";
import { ROOT, SPECS_DIR } from "../utils/paths.mjs";

/** A catalog id used as a Playwright tag, such as `@EF-PERM-02`. */
const SCENARIO_TAG_RE = /@([A-Z]+-[A-Z0-9]+-\d+)\b/g;

/** Catalog ids tagged in a `test()` options object, which sits between the title and the callback. */
function scenarioIds(afterTitle) {
  const end = afterTitle.search(/\basync\b|=>/);
  const options = end === -1 ? "" : afterTitle.slice(0, end);
  return [...options.matchAll(SCENARIO_TAG_RE)].map((m) => m[1]);
}

/** `test()` titles and scenario tags, flagging the tests that never run. */
export function extractTests(content) {
  const tests = [];
  const re = /\btest(?:\.(skip|fixme|only))?\s*\(\s*(['"`])([\s\S]*?)\2/g;
  let m;
  while ((m = re.exec(content)) !== null) {
    tests.push({
      skipped: m[1] === "skip" || m[1] === "fixme",
      title: m[3].replace(/\s+/g, " ").trim(),
      ids: scenarioIds(content.slice(re.lastIndex, re.lastIndex + 500)),
    });
  }
  return tests;
}

/** Which viewport folder a spec lives in. */
export function specBucket(specPath) {
  if (specPath.includes("/specs/desktop/")) return "desktop";
  if (specPath.includes("/specs/mobile/")) return "mobile";
  return "all";
}

export function collectSpecs() {
  return walkFiles(SPECS_DIR, ".spec.ts").map((file) => {
    const rel = posixRel(ROOT, file);
    const tests = extractTests(readFileSync(file, "utf8"));
    return {
      file: rel,
      bucket: specBucket(rel),
      tests,
      testCount: tests.length,
      skippedCount: tests.filter((t) => t.skipped).length,
    };
  });
}
