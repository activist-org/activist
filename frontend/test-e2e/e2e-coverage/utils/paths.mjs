// SPDX-License-Identifier: AGPL-3.0-or-later
/** Absolute paths the coverage tool reads and writes. */

import { join } from "path";
import { fileURLToPath } from "url";

export const FRONTEND_DIR = fileURLToPath(new URL("../../..", import.meta.url));
export const SPECS_DIR = join(FRONTEND_DIR, "test-e2e/specs");
export const CATALOG_DIR = join(FRONTEND_DIR, "test-e2e/e2e-coverage/catalog");
export const REPORT_PATH = join(
  FRONTEND_DIR,
  "test-results/e2e-coverage-latest.md"
);
