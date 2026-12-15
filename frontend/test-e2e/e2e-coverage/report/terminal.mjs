// SPDX-License-Identifier: AGPL-3.0-or-later
/** The short plain-text summary printed to the terminal. */

import { MIN_COVERED_SCENARIOS } from "../scoring/baseline.mjs";
import { needsTest, statusLabel } from "./status.mjs";

function idWidth(rows) {
  return Math.max(...rows.map((row) => row.id.length));
}

/** Missing scenarios grouped by area, one aligned line each with its tag. */
export function missingByArea(result) {
  const open = result.rows.filter(needsTest);
  if (open.length === 0) return ["  None. Every required scenario has a test."];
  const width = idWidth(open) + 1;
  return result.areas
    .filter((area) => area.rows.some(needsTest))
    .flatMap((area) => [
      `  ${area.name}`,
      ...area.rows
        .filter(needsTest)
        .map(
          (row) =>
            `    @${row.id.padEnd(width)}${row.name}${row.status === "partial" ? " (tagged tests are all skipped)" : ""}`
        ),
      "",
    ]);
}

function everyScenario(result) {
  const width = idWidth(result.rows) + 1;
  return result.areas.flatMap((area) => [
    `  ${area.name} (${area.covered}/${area.required})`,
    ...area.rows.flatMap((row) => [
      `    ${statusLabel(row).padEnd(12)}${row.id.padEnd(width)}${row.name}`,
      ...row.tests.map(
        (t) => `${" ".repeat(16 + width)}${t.title} (${t.file})`
      ),
      ...(row.required ? [] : [`${" ".repeat(16 + width)}${row.reason}`]),
    ]),
    "",
  ]);
}

export function summarize(result, { verbose = false, reportPath }) {
  const lines = [
    `E2E scenario coverage: ${result.covered} of ${result.required} required scenarios covered (${result.pct}%). The gate needs ${MIN_COVERED_SCENARIOS}.`,
    `${result.missing} missing, ${result.partial} with only skipped tests, ${result.deferred} deferred (listed, not counted).`,
    "",
    "Missing, by area. Paste the tag onto the test that proves it:",
    "",
    ...missingByArea(result),
  ];
  if (verbose) {
    lines.push("Every scenario, by area:", "", ...everyScenario(result));
  }
  lines.push(
    "To record a behavior that is not listed: yarn test:e2e:coverage --new",
    `Full report, with links to the spec files: ${reportPath}`
  );
  return lines.join("\n");
}
