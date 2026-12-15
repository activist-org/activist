// SPDX-License-Identifier: AGPL-3.0-or-later
/** The short plain-text output printed to the terminal. */

import { READERS } from "../parsers/read-tests.mjs";
import { needsTest, statusLabel } from "./status.mjs";

function idWidth(rows) {
  return Math.max(...rows.map((row) => row.id.length)) + 1;
}

/**
 * The rows that pass `include`, grouped under their area, one aligned line
 * each with its tag. `details(row)` adds indented lines below a row.
 */
export function linesByArea(result, include, details = () => []) {
  const rows = result.rows.filter(include);
  if (rows.length === 0) return [];
  const width = idWidth(rows);
  return result.areas
    .filter((area) => area.rows.some(include))
    .flatMap((area) => [
      `  ${area.name}`,
      ...area.rows
        .filter(include)
        .flatMap((row) => [
          `    @${row.id.padEnd(width)}${row.name}${row.status === "partial" ? " (tagged tests are all skipped)" : ""}`,
          ...details(row).map((line) => `${" ".repeat(5 + width)}${line}`),
        ]),
      "",
    ]);
}

function everyScenario(result) {
  const width = idWidth(result.rows);
  const indent = " ".repeat(16 + width);
  return result.areas.flatMap((area) => [
    `  ${area.name} (${area.covered}/${area.required})`,
    ...area.rows.flatMap((row) => [
      `    ${statusLabel(row).padEnd(12)}${row.id.padEnd(width)}${row.name}`,
      ...row.tests.map((t) => `${indent}${t.title} (${t.file})`),
      ...(row.required ? [] : [`${indent}${row.reason}`]),
    ]),
    "",
  ]);
}

export function summarize(result, { verbose = false, reportPath, reader }) {
  const missing = linesByArea(result, needsTest);
  const lines = [
    `E2E scenario coverage: ${result.covered} of ${result.required} required scenarios have a test (${result.pct}%).`,
    `${result.missing} missing, ${result.partial} with only skipped tests, ${result.deferred} deferred (listed, not counted).`,
    "",
  ];
  if (missing.length > 0) {
    lines.push(
      "Missing, by area. Paste the tag onto the test that proves it:",
      "",
      ...missing
    );
  } else {
    lines.push("Every required scenario has a test.", "");
  }
  if (verbose) {
    lines.push("Every scenario, by area:", "", ...everyScenario(result));
  }
  lines.push(
    "To record a behavior that is not listed: yarn test:e2e:coverage --new",
    `Full report, with links to the spec files: ${reportPath}`,
    `Tags read by: ${READERS[reader]}`
  );
  return lines.join("\n");
}
