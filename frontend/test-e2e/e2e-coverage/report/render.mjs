// SPDX-License-Identifier: AGPL-3.0-or-later
/** The full Markdown report saved to test-results/e2e-coverage-latest.md. */

import { MIN_COVERED_SCENARIOS } from "../scoring/baseline.mjs";
import { needsTest, statusLabel } from "./status.mjs";

// The report is saved in frontend/test-results/, so specs are one level up.
const SPEC_LINK_BASE = "../test-e2e/specs/";

const cell = (text) => text.replace(/\|/g, "/");

function nextStep(result) {
  const open = result.missing + result.partial;
  if (open === 0) return "> **Every required scenario has a test.**";
  return `> **Next step:** ${open} scenarios need a test. Pick one under **Missing scenarios**, write the test, and paste the tag shown onto it. To record a behavior that is not listed, run \`yarn test:e2e:coverage --new\`.`;
}

function missingSection(result) {
  const areas = result.areas.filter((area) => area.rows.some(needsTest));
  if (areas.length === 0) return ["_None._"];
  return areas.flatMap((area) => [
    `### ${area.name}`,
    "",
    "| ID | Scenario | Tag to paste on the test |",
    "|----|----------|--------------------------|",
    ...area.rows
      .filter(needsTest)
      .map(
        (row) =>
          `| ${row.id} | ${cell(row.name)} | \`{ tag: "@${row.id}" }\`${row.status === "partial" ? " (tagged tests are all skipped)" : ""} |`
      ),
    "",
  ]);
}

function deferredSection(result) {
  const deferred = result.rows.filter((row) => !row.required);
  if (deferred.length === 0) return ["_None._"];
  return [
    "| ID | Scenario | Why it is not counted yet |",
    "|----|----------|---------------------------|",
    ...deferred.map(
      (row) => `| ${row.id} | ${cell(row.name)} | ${cell(row.reason)} |`
    ),
  ];
}

function statsTable(firstColumn, entries) {
  return [
    `| ${firstColumn} | Meaning | Covered | Missing | Deferred | Coverage |`,
    "|------|---------|--------:|--------:|---------:|---------:|",
    ...entries.map(
      (entry) =>
        `| **${entry.code}** | ${entry.name} | ${entry.covered}/${entry.required} | ${entry.missing + entry.partial} | ${entry.deferred} | ${entry.required ? `${entry.pct}%` : "-"} |`
    ),
  ];
}

function claimedBy(row) {
  const links = row.tests.map(
    (t) => `[${cell(t.title)}](${encodeURI(SPEC_LINK_BASE + t.file)})`
  );
  if (!row.required) links.push(`_${cell(row.reason)}_`);
  return links.join("<br>") || "-";
}

function everyScenarioSection(result) {
  return result.areas.flatMap((area) => [
    `<details><summary><b>${area.name}</b> (${area.code}): ${area.covered}/${area.required} covered</summary>`,
    "",
    "| ID | Scenario | Status | Tests that claim it |",
    "|----|----------|--------|---------------------|",
    ...area.rows.map(
      (row) =>
        `| ${row.id} | ${cell(row.name)} | ${statusLabel(row)} | ${claimedBy(row)} |`
    ),
    "",
    "</details>",
    "",
  ]);
}

export function render(result) {
  return [
    "# E2E scenario coverage",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)}. A scenario is covered when a test that runs is tagged with its id, for example \`{ tag: "@EF-PERM-01" }\`: area \`EF\` (Event FAQ), kind \`PERM\` (permissions), first case. The catalog lives in \`frontend/test-e2e/e2e-coverage/catalog/\`.`,
    "",
    nextStep(result),
    "",
    "| Metric | Value |",
    "|--------|-------|",
    `| Required scenarios | **${result.required}** |`,
    `| Covered | **${result.covered} (${result.pct}%)**, gate needs at least ${MIN_COVERED_SCENARIOS} |`,
    `| Skipped tests only | ${result.partial} |`,
    `| Missing | ${result.missing} |`,
    `| Deferred (listed, not counted) | ${result.deferred} |`,
    `| Spec files | ${result.specFiles} |`,
    `| \`test()\` cases | ${result.testCount} (${result.skippedCount} skip/fixme) |`,
    "",
    "## Missing scenarios",
    "",
    ...missingSection(result),
    "",
    "## Deferred scenarios",
    "",
    "Known gaps that cannot be tested yet. They do not count toward the percentage.",
    "",
    ...deferredSection(result),
    "",
    "## Coverage by kind of test",
    "",
    "The middle part of an id (`PERM` in `EF-PERM-01`).",
    "",
    ...statsTable("Kind", result.categories),
    "",
    "## Coverage by area",
    "",
    "The first part of an id (`EF` in `EF-PERM-01`).",
    "",
    ...statsTable("Area", result.areas),
    "",
    "## Every scenario",
    "",
    "Open an area to see each scenario and the tests that claim it. Test titles link to their spec files.",
    "",
    ...everyScenarioSection(result),
  ].join("\n");
}
