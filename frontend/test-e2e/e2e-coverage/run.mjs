// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/**
 * CLI entry. Run from `frontend/`; `--help` lists the flags.
 */

import { buildReport } from "./report/build-report.mjs";
import { emit } from "./report/emit.mjs";
import { renderRoutesMarkdown } from "./report/render-routes-markdown.mjs";
import { renderScenarioMarkdown } from "./report/render-scenario-markdown.mjs";
import { renderTerminal } from "./report/render-terminal.mjs";
import { USAGE, parseArgs } from "./utils/cli-args.mjs";

export function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    console.log(USAGE);
    return;
  }
  if (args.unknown.length > 0) {
    console.error(`Unknown flag: ${args.unknown.join(", ")}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }

  let report;
  try {
    report = buildReport();
  } catch (err) {
    console.error(err.message);
    process.exitCode = 2;
    return;
  }

  if (args.check) {
    check(report, args);
    return;
  }

  if (args.json) emit(JSON.stringify(report, null, 2), args);
  else if (args.uncovered) emit(renderTerminal(report), args);
  else if (args.routes) emit(renderRoutesMarkdown(report), args);
  else emit(renderScenarioMarkdown(report, args), args);
}

/** The gate: passes quietly, or lists every gap and exits 1. */
function check(report, args) {
  const { covered, required, pct } = report.scenarioMatrix;
  const summary = `Required scenarios: ${covered}/${required} covered (${pct}%), gate needs ${report.minRequiredScenarioPct}%.`;

  if (pct >= report.minRequiredScenarioPct) {
    console.log(summary);
    return;
  }

  emit(renderTerminal(report), args);
  console.error(`E2E coverage gate failed. ${summary}`);
  process.exitCode = 1;
}
