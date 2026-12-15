// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/**
 * E2E scenario coverage: which catalog rows have a test that claims them.
 *
 * Reading order for newcomers:
 *   catalog/        the checklist of behaviors (data only)
 *   parsers/        reads `test()` calls and their tags from the spec files
 *   scoring/        marks each row covered, partial or missing; the `--check` gate
 *   report/         turns the result into the Markdown report
 *   new-scenario/   the guided `--new` command that adds catalog rows
 */

import { mkdirSync, writeFileSync } from "fs";
import { dirname, relative } from "path";

import { SCENARIOS } from "./catalog/index.mjs";
import { newScenario } from "./new-scenario/prompts.mjs";
import { readTests } from "./parsers/spec-tests.mjs";
import { legend } from "./report/legend.mjs";
import { render } from "./report/render.mjs";
import { summarize } from "./report/terminal.mjs";
import { MIN_COVERED_SCENARIOS } from "./scoring/baseline.mjs";
import { checkGate } from "./scoring/gate.mjs";
import { score } from "./scoring/score.mjs";
import { REPORT_PATH } from "./utils/paths.mjs";

const USAGE = `Usage, from frontend/: node test-e2e/scripts/e2e-coverage.mjs [flag]

  (no flag)                        summary and missing scenarios, grouped by area
  --verbose                        also every scenario, plus the tests that claim it
  --check                          exit 1 if fewer than ${MIN_COVERED_SCENARIOS} scenarios are covered
  --new                            add a scenario, asking which page and kind of test
  --new <AREA>-<KIND> "<sentence>"  add a scenario without the questions
  --help                           show this message`;

/** Saves the full Markdown report and prints the short terminal summary. */
function report(result, verbose) {
  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, `${render(result)}\n`);
  const reportPath = relative(process.cwd(), REPORT_PATH);
  console.log(summarize(result, { verbose, reportPath }));
}

export function main(argv = process.argv.slice(2)) {
  if (argv[0] === "--new") return newScenario(argv.slice(1));

  const flags = ["--verbose", "--check", "--help"];
  const unknown = argv.filter((arg) => !flags.includes(arg));
  if (unknown.length > 0) {
    console.error(`Unknown flag: ${unknown.join(", ")}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  if (argv.includes("--help")) {
    console.log(`${USAGE}\n\n${legend()}`);
    return;
  }

  let result;
  try {
    result = score(SCENARIOS, readTests());
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
    return;
  }

  if (argv.includes("--check")) {
    process.exitCode = checkGate(result);
    return;
  }
  report(result, argv.includes("--verbose"));
}
