// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/**
 * E2E scenario coverage: which catalog rows have a test that claims them.
 *
 * Reading order for newcomers:
 *   catalog/        the checklist of behaviors (data only)
 *   parsers/        lists the tests and their tags, with Playwright when installed
 *   scoring/        marks each row covered, partial or missing; the `--check` gate
 *   report/         the terminal summary and the saved Markdown report
 *   new-scenario/   the guided `--new` command that adds catalog rows
 *   utils/          paths, and reading another branch with git
 */

import { mkdirSync, writeFileSync } from "fs";
import { dirname, relative } from "path";

import { SCENARIOS } from "./catalog/index.mjs";
import { newScenario } from "./new-scenario/prompts.mjs";
import { defaultReader, readTests } from "./parsers/read-tests.mjs";
import { legend } from "./report/legend.mjs";
import { render } from "./report/render.mjs";
import { summarize } from "./report/terminal.mjs";
import { DEFAULT_BASE, checkAgainst } from "./scoring/gate.mjs";
import { score } from "./scoring/score.mjs";
import { REPORT_PATH } from "./utils/paths.mjs";

const USAGE = `Usage, from frontend/: node test-e2e/scripts/e2e-coverage.mjs [flag]

  (no flag)                        summary and missing scenarios, grouped by area
  --verbose                        also every scenario, plus the tests that claim it
  --check [branch]                 exit 1 if a scenario that has a test on the branch
                                   (default ${DEFAULT_BASE}) has none here
  --new                            add a scenario, asking which page and kind of test
  --new <AREA>-<KIND> "<sentence>"  add a scenario without the questions
  --help                           show this message`;

/** Saves the full Markdown report and prints the short terminal summary. */
function report(result, verbose, reader) {
  mkdirSync(dirname(REPORT_PATH), { recursive: true });
  writeFileSync(REPORT_PATH, `${render(result, { reader })}\n`);
  const reportPath = relative(process.cwd(), REPORT_PATH);
  console.log(summarize(result, { verbose, reportPath, reader }));
}

/** Reads and scores this checkout, then runs what the flags ask for. */
async function run(argv) {
  const reader = defaultReader();
  const tests = readTests(undefined, reader);
  const result = score(SCENARIOS, tests);

  if (argv[0] === "--check") {
    const ref = argv[1] ?? DEFAULT_BASE;
    return checkAgainst(ref, { scenarios: SCENARIOS, tests, result }, reader);
  }
  report(result, argv.includes("--verbose"), reader);
  return 0;
}

function unknownArgs(argv) {
  if (argv[0] === "--check") return argv.slice(2);
  return argv.filter((arg) => !["--verbose", "--help"].includes(arg));
}

export async function main(argv = process.argv.slice(2)) {
  if (argv[0] === "--new") return newScenario(argv.slice(1));

  const unknown = unknownArgs(argv);
  if (unknown.length > 0) {
    console.error(`Unknown argument: ${unknown.join(", ")}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  if (argv.includes("--help")) {
    console.log(`${USAGE}\n\n${legend()}`);
    return;
  }

  try {
    process.exitCode = await run(argv);
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
  }
}
