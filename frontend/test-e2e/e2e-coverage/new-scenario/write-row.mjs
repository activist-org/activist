// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/** Writes a new scenario row, and a new area when needed, into the catalog files. */

import { readFileSync, readdirSync, writeFileSync } from "fs";
import { join, relative } from "path";

import { SCENARIOS } from "../catalog/index.mjs";
import { CATALOG_DIR } from "../utils/paths.mjs";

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
export function areaFiles() {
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
