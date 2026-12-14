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
import { createInterface } from "readline/promises";
import { fileURLToPath } from "url";

import { CATEGORIES, ID_PREFIXES, SCENARIOS } from "./catalog/index.mjs";

/**
 * Covered scenarios the suite must keep. Losing a covered scenario fails the
 * gate; recording a new gap does not. Raise this when the report says to.
 */
export const MIN_COVERED_SCENARIOS = 114;

const FRONTEND_DIR = fileURLToPath(new URL("../..", import.meta.url));
const SPECS_DIR = join(FRONTEND_DIR, "test-e2e/specs");
const REPORT_PATH = join(FRONTEND_DIR, "test-results/e2e-coverage-latest.md");
const CATALOG_DIR = join(FRONTEND_DIR, "test-e2e/e2e-coverage/catalog");

const USAGE = `Usage, from frontend/: node test-e2e/scripts/e2e-coverage.mjs [flag]

  (no flag)                        summary and missing scenarios
  --verbose                        every scenario, plus the tests that claim it
  --check                          exit 1 if fewer than ${MIN_COVERED_SCENARIOS} scenarios are covered
  --new                            add a scenario, asking which page and kind of test
  --new <AREA>-<KIND> "<sentence>"  add a scenario without the questions
  --help                           show this message`;

function legend() {
  const list = (codes) =>
    Object.entries(codes)
      .map(([code, name]) => `  ${code.padEnd(6)}${name}`)
      .join("\n");
  return `Areas (first part of an id):\n${list(ID_PREFIXES)}\n\nKinds of test (middle part):\n${list(CATEGORIES)}`;
}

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

function explainUnknownTag(id, test) {
  const [prefix, category] = id.split("-");
  const where = `Tag @${id} on "${test.title}" (${test.file})`;
  if (!ID_PREFIXES[prefix]) {
    return `${where}: "${prefix}" is not an area.\n\n${legend()}`;
  }
  if (!CATEGORIES[category]) {
    return `${where}: "${category}" is not a kind of test.\n\n${legend()}`;
  }
  return `${where} has no catalog row. Fix the tag, or add the scenario with:\n  yarn test:e2e:coverage --new ${prefix}-${category} "<what the test proves>"\nand use the tag it prints.`;
}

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
    t.ids.filter((id) => !known.has(id)).map((id) => explainUnknownTag(id, t))
  );
  // A tag with no catalog row is almost always a typo, and would count for nothing.
  if (unknown.length > 0) throw new Error(unknown.join("\n\n"));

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

// MARK: New scenario

/** The catalog file that already holds rows for `prefix`, so a new row lands next to its neighbors. */
function catalogFileFor(prefix) {
  const idOfArea = new RegExp(`"${prefix}-[A-Z0-9]+-\\d+"`);
  const file = readdirSync(CATALOG_DIR)
    .filter((name) => name.endsWith(".mjs"))
    .find((name) =>
      idOfArea.test(readFileSync(join(CATALOG_DIR, name), "utf8"))
    );
  if (!file) {
    throw new Error(
      `No catalog file has ${prefix} rows yet. Add the first one by hand in e2e-coverage/catalog/.`
    );
  }
  return join(CATALOG_DIR, file);
}

/** One row in the shape Prettier would write it. */
function formatRow(id, name) {
  const oneLine = `  c(${JSON.stringify(id)}, ${JSON.stringify(name)}),`;
  if (oneLine.length <= 80) return oneLine;
  return `  c(\n    ${JSON.stringify(id)},\n    ${JSON.stringify(name)}\n  ),`;
}

/** Catalog files that hold rows, keyed by file name, with their one-line description. */
function areaFiles() {
  const helpers = [
    "index.mjs",
    "case.mjs",
    "categories.mjs",
    "id-prefixes.mjs",
  ];
  return Object.fromEntries(
    readdirSync(CATALOG_DIR)
      .filter((file) => file.endsWith(".mjs") && !helpers.includes(file))
      .sort()
      .map((file) => {
        const doc = readFileSync(join(CATALOG_DIR, file), "utf8").match(
          /\/\*\*\s*(.*?)\s*\*\//
        );
        return [file, doc ? doc[1] : file];
      })
  );
}

/** Registers a new area code in the legend and starts its section at the end of `file`. */
function addArea(code, areaName, file, row) {
  const legendPath = join(CATALOG_DIR, "id-prefixes.mjs");
  const legendFile = readFileSync(legendPath, "utf8");
  writeFileSync(
    legendPath,
    legendFile.replace(
      /\n};\s*$/,
      `\n  ${code}: ${JSON.stringify(areaName)},\n};\n`
    )
  );

  const path = join(CATALOG_DIR, file);
  const catalog = readFileSync(path, "utf8");
  writeFileSync(
    path,
    catalog.replace(/\n\];\s*$/, `\n\n  // MARK: ${areaName}\n\n${row}\n];\n`)
  );
  console.log(
    `\nAdded area ${code} (${areaName}) to ${relative(process.cwd(), legendPath)}.`
  );
  return path;
}

/**
 * Adds the row after the last row of the same area and kind (or area), and
 * returns its id. With `newArea`, the area is created first.
 */
export function addScenario(prefix, category, name, newArea) {
  const used = SCENARIOS.map((row) => row.id)
    .filter((id) => id.startsWith(`${prefix}-${category}-`))
    .map((id) => Number(id.split("-")[2]));
  const id = `${prefix}-${category}-${String(Math.max(0, ...used) + 1).padStart(2, "0")}`;

  let file;
  if (newArea) {
    file = addArea(prefix, newArea.name, newArea.file, formatRow(id, name));
  } else {
    file = catalogFileFor(prefix);
    const lines = readFileSync(file, "utf8").split("\n");
    const lastIndexOf = (re) => lines.findLastIndex((line) => re.test(line));
    let at = lastIndexOf(new RegExp(`"${prefix}-${category}-\\d+"`));
    if (at === -1) at = lastIndexOf(new RegExp(`"${prefix}-[A-Z0-9]+-\\d+"`));
    // A row Prettier wrapped ends on the first line closing the `c(` call.
    while (!/\),\s*$/.test(lines[at])) at += 1;
    lines.splice(at + 1, 0, formatRow(id, name));
    writeFileSync(file, lines.join("\n"));
  }

  console.log(
    `\nAdded to ${relative(process.cwd(), file)}:\n${formatRow(id, name)}`
  );
  console.log(`\nPaste this on the test that proves it:\n  { tag: "@${id}" }`);
  return id;
}

/** Numbered menu over `codes`. With `extra`, a last option that returns null. */
async function choose(rl, question, codes, extra) {
  const entries = Object.entries(codes);
  const count = entries.length + (extra ? 1 : 0);
  console.log(`\n${question}`);
  entries.forEach(([code, name], i) =>
    console.log(`  ${String(i + 1).padStart(2)}. ${name} (${code})`)
  );
  if (extra) console.log(`  ${String(count).padStart(2)}. ${extra}`);
  for (;;) {
    const answer = (await rl.question("> ")).trim();
    if (extra && Number(answer) === count) return null;
    const pick =
      entries[Number(answer) - 1] ??
      entries.find(([code]) => code === answer.toUpperCase());
    if (pick) return pick[0];
    console.log(`Type a number from 1 to ${count}.`);
  }
}

async function ask(rl, question, isValid, hint) {
  for (;;) {
    const answer = (await rl.question(`\n${question}\n> `)).trim();
    if (isValid(answer)) return answer;
    console.log(hint);
  }
}

async function askForNewArea(rl) {
  const name = await ask(
    rl,
    "Name of the new area, as a reader would say it (for example: Event tasks)?",
    (answer) => answer.length > 0,
    "Type a name."
  );
  const code = (
    await ask(
      rl,
      "Short code for it, 1 to 3 capital letters (for example: ET)?",
      (answer) =>
        /^[A-Z]{1,3}$/.test(answer.toUpperCase()) &&
        !ID_PREFIXES[answer.toUpperCase()],
      `Use 1 to 3 letters that are not already an area: ${Object.keys(ID_PREFIXES).join(", ")}.`
    )
  ).toUpperCase();
  const file = await choose(
    rl,
    "Which catalog file should it go in?",
    areaFiles()
  );
  return { code, name, file };
}

async function askForScenario() {
  if (!process.stdin.isTTY) {
    console.error(
      `--new needs a terminal to ask questions. Without one, run:\n  yarn test:e2e:coverage --new <AREA>-<KIND> "<what the test proves>"\n\n${legend()}`
    );
    process.exitCode = 2;
    return;
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    let prefix = await choose(
      rl,
      "Which page is the test for?",
      ID_PREFIXES,
      "A new area not listed here"
    );
    const newArea = prefix ? undefined : await askForNewArea(rl);
    prefix ??= newArea.code;
    const category = await choose(rl, "What kind of test is it?", CATEGORIES);
    let name = "";
    while (!name) {
      name = (
        await rl.question("\nIn one sentence, what does the test prove?\n> ")
      ).trim();
    }
    addScenario(prefix, category, name, newArea);
  } finally {
    rl.close();
  }
}

function newScenario(args) {
  if (args.length === 0) return askForScenario();
  const [code, name] = args;
  const [prefix, category, extra] = (code ?? "").toUpperCase().split("-");
  if (!ID_PREFIXES[prefix] || !CATEGORIES[category] || extra || !name?.trim()) {
    console.error(
      `Expected: --new <AREA>-<KIND> "<what the test proves>", for example --new EF-PERM "Member cannot delete a question". For an area that is not listed, run --new with nothing after it.\n\n${legend()}`
    );
    process.exitCode = 2;
    return;
  }
  addScenario(prefix, category, name.trim());
}

// MARK: CLI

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
    const summary = `Required scenarios: ${result.covered}/${result.required} covered (${result.pct}%), gate needs at least ${MIN_COVERED_SCENARIOS} covered.`;
    if (result.covered >= MIN_COVERED_SCENARIOS) {
      console.log(summary);
      if (result.covered > MIN_COVERED_SCENARIOS) {
        console.log(
          `Coverage went up. Set MIN_COVERED_SCENARIOS to ${result.covered} in test-e2e/e2e-coverage/coverage.mjs to keep it.`
        );
      }
      return;
    }
    console.error(missingLines(result).join("\n"));
    console.error(
      `\nE2E coverage gate failed: a scenario that had a test lost it. ${summary} Re-tag or restore the test, or lower MIN_COVERED_SCENARIOS if the feature was removed.`
    );
    process.exitCode = 1;
    return;
  }

  const report = render(result, { verbose: argv.includes("--verbose") });
  console.log(report);
  mkdirSync(join(FRONTEND_DIR, "test-results"), { recursive: true });
  writeFileSync(REPORT_PATH, `${report}\n`);
  console.error(`Wrote ${relative(process.cwd(), REPORT_PATH)}`);
}
