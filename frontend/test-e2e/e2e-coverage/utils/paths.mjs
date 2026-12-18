// SPDX-License-Identifier: AGPL-3.0-or-later
/** Absolute paths the coverage tool reads and writes. */

import { join } from "path";
import { fileURLToPath } from "url";

export const FRONTEND_DIR = fileURLToPath(new URL("../../..", import.meta.url));
export const CATALOG_DIR = catalogDir(FRONTEND_DIR);
export const REPORT_PATH = join(
  FRONTEND_DIR,
  "test-results/e2e-coverage-latest.md"
);

// Functions of a frontend folder, so the same layout can be read from another branch.

export function specsDir(frontendDir) {
  return join(frontendDir, "test-e2e/specs");
}

export function catalogDir(frontendDir) {
  return join(frontendDir, "test-e2e/e2e-coverage/catalog");
}

/** Playwright's command line script, run with `node` so it works on every OS. */
export function playwrightCli(frontendDir) {
  return join(frontendDir, "node_modules/@playwright/test/cli.js");
}
