// SPDX-License-Identifier: AGPL-3.0-or-later
/** Turns a scored result into the Markdown report. */

import { ID_PREFIXES } from "../catalog/index.mjs";
import { MIN_COVERED_SCENARIOS } from "../scoring/baseline.mjs";
import { legend } from "./legend.mjs";

const STATUS_LABEL = {
  covered: "✅ covered",
  partial: "⚠️ skipped",
  missing: "❌ missing",
};

export function missingLines(result) {
  const missing = result.rows.filter(
    (row) => row.required && row.status !== "covered"
  );
  if (missing.length === 0) return ["_None._"];
  return [
    "| ID | Area | Scenario | Tag to add to the test that proves it |",
    "|----|------|----------|----------------------------------------|",
    ...missing.map(
      (row) =>
        `| ${row.id} | ${ID_PREFIXES[row.prefix]} | ${row.name} | \`{ tag: "@${row.id}" }\`${row.status === "partial" ? " (tagged tests are all skip/fixme)" : ""} |`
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

export function render(result, { verbose = false } = {}) {
  const lines = [
    "# E2E scenario coverage",
    "",
    `Generated ${new Date().toISOString().slice(0, 10)}. A scenario is covered when a test that runs is tagged with its id, for example \`{ tag: "@EF-PERM-01" }\`. The catalog lives in \`frontend/test-e2e/e2e-coverage/catalog/\`.`,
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
    "To cover one, paste its tag onto the test that proves it. To add a new scenario, run `yarn test:e2e:coverage --new`.",
    "",
    ...missingLines(result),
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
    "## Id legend",
    "",
    "`EF-PERM-01` is area `EF` (Event FAQ), kind `PERM` (Permissions), first case.",
    "",
    "```text",
    legend(),
    "```",
    "",
  ];

  if (verbose) {
    lines.push("## Every scenario", "");
    lines.push("| ID | Scenario | Status | Claimed by |");
    lines.push("|----|----------|--------|------------|");
    for (const row of result.rows) {
      const status = row.required ? STATUS_LABEL[row.status] : "⏳ deferred";
      const claimedBy = row.tests
        .map((t) => `\`${t.title.replace(/\|/g, "/")}\` (${t.file})`)
        .join("<br>");
      lines.push(
        `| ${row.id} | ${row.name} | ${status} | ${claimedBy || "-"} |`
      );
    }
    lines.push("");
  } else {
    lines.push(
      "Every scenario and the tests that claim it: `yarn test:e2e:coverage --verbose`.",
      ""
    );
  }

  return lines.join("\n");
}
