// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/**
 * E2E scenario coverage: which catalog rows have a test that claims them.
 *
 * Static analysis only. It reads the spec files and never starts a browser.
 * A test claims a row by carrying its id as a tag: `{ tag: "@EF-PERM-01" }`.
 */

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "fs";
import { join, relative } from "path";
import { fileURLToPath } from "url";

import { CATEGORIES, ID_PREFIXES, SCENARIOS } from "./catalog/index.mjs";

/** Required-scenario coverage the suite must keep. Raise this as gaps close. */
export const MIN_REQUIRED_SCENARIO_PCT = 90;

const FRONTEND_DIR = fileURLToPath(new URL("../..", import.meta.url));
const SPECS_DIR = join(FRONTEND_DIR, "test-e2e/specs");
const REPORT_PATH = join(FRONTEND_DIR, "test-results/e2e-coverage-latest.md");

const USAGE = `Usage, from frontend/: node test-e2e/scripts/e2e-coverage.mjs [flag]

  (no flag)   summary and missing scenarios
  --verbose   every scenario, plus the tests that claim it
  --check     exit 1 when required coverage is below ${MIN_REQUIRED_SCENARIO_PCT}%
  --help      show this message`;

// MARK: Read

const TEST_RE = /\btest(?:\.(skip|fixme|only))?\s*\(\s*(['"`])([\s\S]*?)\2/g;
const SCENARIO_TAG_RE = /@([A-Z]+-[A-Z0-9]+-\d+)\b/g;

/** Catalog ids tagged in a `test()` options object, which sits between the title and the callback. */
function scenarioIds(afterTitle) {
  const end = afterTitle.search(/\basync\b|=>/);
  const options = end === -1 ? "" : afterTitle.slice(0, end);
  return [...options.matchAll(SCENARIO_TAG_RE)].map((m) => m[1]);
}

/** Every `test()` declared in the spec files, as `{ file, title, skipped, ids }`. */
export function readTests() {
  const specFiles = readdirSync(SPECS_DIR, { recursive: true })
    .filter((file) => file.endsWith(".spec.ts"))
    .sort();

  return specFiles.flatMap((file) => {
    const content = readFileSync(join(SPECS_DIR, file), "utf8");
    return [...content.matchAll(TEST_RE)].map((m) => ({
      // Forward slashes so the report reads the same on Windows.
      file: file.split("\\").join("/"),
      title: m[3].replace(/\s+/g, " ").trim(),
      skipped: m[1] === "skip" || m[1] === "fixme",
      ids: scenarioIds(content.slice(m.index + m[0].length).slice(0, 500)),
    }));
  });
}

// MARK: Score

function pct(covered, required) {
  return required ? Math.round((covered / required) * 100) : 0;
}

/** Counts the required rows in a list by status. */
function tally(rows) {
  const required = rows.filter((row) => row.required);
  const count = (status) =>
    required.filter((row) => row.status === status).length;
  const covered = count("covered");
  return {
    required: required.length,
    covered,
    partial: count("partial"),
    missing: count("missing"),
    deferred: rows.length - required.length,
    pct: pct(covered, required.length),
  };
}

/**
 * Marks each catalog row:
 *
 *   covered  a test that runs carries the row's id
 *   partial  every test that carries it is skip/fixme
 *   missing  no test carries it
 */
export function score(scenarios, tests) {
  const known = new Set(scenarios.map((row) => row.id));
  const unknown = tests.flatMap((t) =>
    t.ids.filter((id) => !known.has(id)).map((id) => `@${id} in ${t.file}`)
  );
  // A tag with no catalog row is almost always a typo, and would count for nothing.
  if (unknown.length > 0) {
    throw new Error(
      `Scenario tag with no catalog row: ${unknown.join(", ")}. Add the row to e2e-coverage/catalog/ or fix the tag.`
    );
  }

  const rows = scenarios.map((row) => {
    const [prefix, category] = row.id.split("-");
    const claimedBy = tests.filter((t) => t.ids.includes(row.id));
    const running = claimedBy.filter((t) => !t.skipped);
    let status = "missing";
    if (running.length > 0) status = "covered";
    else if (claimedBy.length > 0) status = "partial";
    return {
      ...row,
      prefix,
      category,
      status,
      tests: running.length > 0 ? running : claimedBy,
    };
  });

  const group = (key, names) =>
    Object.entries(names)
      .map(([code, name]) => ({
        code,
        name,
        ...tally(rows.filter((row) => row[key] === code)),
      }))
      .filter((entry) => entry.required + entry.deferred > 0);

  return {
    rows,
    ...tally(rows),
    areas: group("prefix", ID_PREFIXES),
    categories: group("category", CATEGORIES),
    specFiles: new Set(tests.map((t) => t.file)).size,
    testCount: tests.length,
    skippedCount: tests.filter((t) => t.skipped).length,
  };
}

// MARK: Render

const STATUS_LABEL = {
  covered: "✅ covered",
  partial: "⚠️ skipped",
  missing: "❌ missing",
};

function missingLines(result) {
  const missing = result.rows.filter(
    (row) => row.required && row.status !== "covered"
  );
  if (missing.length === 0) return ["_None._"];
  return [
    "| ID | Area | Scenario | Why |",
    "|----|------|----------|-----|",
    ...missing.map(
      (row) =>
        `| ${row.id} | ${ID_PREFIXES[row.prefix]} | ${row.name} | ${row.status === "partial" ? "every test tagged with it is skip/fixme" : `no test is tagged \`@${row.id}\``} |`
    ),
  ];
}

function statsTable(firstColumn, entries) {
  return [
    `| ${firstColumn} | Meaning | Covered | Missing | Coverage |`,
    "|------|---------|--------:|--------:|---------:|",
    ...entries
      .filter((entry) => entry.required > 0)
      .map(
        (entry) =>
          `| **${entry.code}** | ${entry.name} | ${entry.covered}/${entry.required} | ${entry.missing + entry.partial} | ${entry.pct}% |`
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
    `| Covered | **${result.covered} (${result.pct}%)**, gate needs ${MIN_REQUIRED_SCENARIO_PCT}% |`,
    `| Skipped tests only | ${result.partial} |`,
    `| Missing | ${result.missing} |`,
    `| Deferred (listed, not counted) | ${result.deferred} |`,
    `| Spec files | ${result.specFiles} |`,
    `| \`test()\` cases | ${result.testCount} (${result.skippedCount} skip/fixme) |`,
    "",
    "## Missing scenarios",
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

// MARK: CLI

export function main(argv = process.argv.slice(2)) {
  const flags = ["--verbose", "--check", "--help"];
  const unknown = argv.filter((arg) => !flags.includes(arg));
  if (unknown.length > 0) {
    console.error(`Unknown flag: ${unknown.join(", ")}\n\n${USAGE}`);
    process.exitCode = 2;
    return;
  }
  if (argv.includes("--help")) {
    console.log(USAGE);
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
    const summary = `Required scenarios: ${result.covered}/${result.required} covered (${result.pct}%), gate needs ${MIN_REQUIRED_SCENARIO_PCT}%.`;
    if (result.pct >= MIN_REQUIRED_SCENARIO_PCT) {
      console.log(summary);
      return;
    }
    console.error(missingLines(result).join("\n"));
    console.error(`\nE2E coverage gate failed. ${summary}`);
    process.exitCode = 1;
    return;
  }

  const report = render(result, { verbose: argv.includes("--verbose") });
  console.log(report);
  mkdirSync(join(FRONTEND_DIR, "test-results"), { recursive: true });
  writeFileSync(REPORT_PATH, `${report}\n`);
  console.error(`Wrote ${relative(process.cwd(), REPORT_PATH)}`);
}
