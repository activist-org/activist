// SPDX-License-Identifier: AGPL-3.0-or-later
/** Reads the tests and their scenario tags, with Playwright when it is installed. */

import { existsSync } from "fs";

import { FRONTEND_DIR, playwrightCli } from "../utils/paths.mjs";
import { readTestsWithPlaywright } from "./playwright-list.mjs";
import { readTestsFromSource } from "./source-scan.mjs";

export const READERS = {
  playwright: "Playwright (exact)",
  source: "source scan (install dependencies for exact results)",
};

/** Playwright when this checkout has it installed, otherwise the source scan. */
export function defaultReader() {
  return existsSync(playwrightCli(FRONTEND_DIR)) ? "playwright" : "source";
}

/** Every test in `frontendDir`, as `{ file, title, skipped, ids }`. */
export function readTests(
  frontendDir = FRONTEND_DIR,
  reader = defaultReader()
) {
  return reader === "playwright"
    ? readTestsWithPlaywright(frontendDir)
    : readTestsFromSource(frontendDir);
}
