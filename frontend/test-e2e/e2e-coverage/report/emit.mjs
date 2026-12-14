// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/** Writes the report to stdout, and also to test-results/ with `--out`. */

import { mkdirSync, writeFileSync } from "fs";
import { dirname, join } from "path";

import { ROOT } from "../utils/paths.mjs";

// eslint-disable-next-line no-control-regex
const ANSI_COLOR = /\x1b\[[0-9;]*m/g;

export function emit(text, args) {
  const body = text.endsWith("\n") ? text : `${text}\n`;
  process.stdout.write(body);
  if (!args.out) return;

  const filename = args.json
    ? "e2e-coverage-latest.json"
    : "e2e-coverage-latest.md";
  const outPath = join(ROOT, "test-results", filename);
  mkdirSync(dirname(outPath), { recursive: true });
  // Terminal colors are unreadable in a saved file.
  writeFileSync(outPath, body.replace(ANSI_COLOR, ""));
  // Keep stdout pure so `--json` stays pipeable.
  console.error(`Wrote ${outPath}`);
}
