// SPDX-License-Identifier: AGPL-3.0-or-later
/** `--uncovered`: colored terminal summary of the scenario and route gaps. */

import { collectMissingCases, missWhy } from "./missing-cases.mjs";

const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const DIM = "\x1b[2m";
const BOLD = "\x1b[1m";
const RESET = "\x1b[0m";

export function renderTerminal(report) {
  const lines = [];

  const matrix = report.scenarioMatrix;
  const missing = collectMissingCases(matrix);
  const gateColor = matrix.pct >= report.minRequiredScenarioPct ? GREEN : RED;
  lines.push(
    `\n${BOLD}${RED}Missing Scenarios (${missing.length})${RESET}  ${gateColor}${matrix.covered}/${matrix.required} = ${matrix.pct}%, gate needs ${report.minRequiredScenarioPct}%${RESET}`
  );
  lines.push("-".repeat(50));
  if (matrix.deferred) {
    lines.push(
      `  ${DIM}${matrix.deferred} deferred row(s) not counted, see --verbose${RESET}`
    );
  }
  for (const { flow, item } of missing) {
    lines.push(
      `  ${RED}✗${RESET}  ${BOLD}${item.id}${RESET}  ${flow.name}: ${item.name}`
    );
    lines.push(
      `     ${DIM}expects \`${item.spec.join(", ")}\`, ${missWhy(item)}${RESET}`
    );
  }

  lines.push(`\n${BOLD}${RED}Uncovered Testable Routes${RESET}`);
  lines.push("-".repeat(50));
  for (const r of report.uncoveredTestableRoutes) {
    lines.push(`  ${RED}✗${RESET}  ${r}`);
  }
  lines.push("");
  lines.push(
    `${DIM}Full report with matched titles: node test-e2e/scripts/e2e-coverage.mjs --verbose${RESET}`
  );
  lines.push("");
  return lines.join("\n");
}
