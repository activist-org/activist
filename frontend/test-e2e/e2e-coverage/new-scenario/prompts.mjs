// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/** The `--new` command: asks for a scenario in plain words, or takes it as arguments. */

import { createInterface } from "readline/promises";

import { CATEGORIES, ID_PREFIXES } from "../catalog/index.mjs";
import { legend } from "../report/legend.mjs";
import { suggestSpecFiles } from "./suggest-spec.mjs";
import { addScenario, areaFiles } from "./write-row.mjs";

function addAndSuggest(prefix, category, name, newArea) {
  addScenario(prefix, category, name, newArea);
  suggestSpecFiles(prefix, category);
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
    addAndSuggest(prefix, category, name, newArea);
  } finally {
    rl.close();
  }
}

export function newScenario(args) {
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
  addAndSuggest(prefix, category, name.trim());
}
