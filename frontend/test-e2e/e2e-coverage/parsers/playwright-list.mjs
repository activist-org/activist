// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Asks Playwright which tests exist and how they are tagged, without running
 * them: `playwright test --list --reporter=json`. This sees every tag the way
 * Playwright does, including tags set on `test.describe`.
 */

import { execFileSync } from "child_process";

import { playwrightCli } from "../utils/paths.mjs";
import { scenarioIdsFromTags } from "./scenario-id.mjs";

function listAsJson(frontendDir) {
  // Keep the JSON on stdout even if the caller's environment redirects it to a file.
  const env = { ...process.env };
  delete env.PLAYWRIGHT_JSON_OUTPUT_NAME;
  delete env.PLAYWRIGHT_JSON_OUTPUT_FILE;
  const stdout = execFileSync(
    process.execPath,
    [playwrightCli(frontendDir), "test", "--list", "--reporter=json"],
    {
      cwd: frontendDir,
      env,
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    }
  );
  return JSON.parse(stdout);
}

function collectSpecs(suite) {
  return [
    ...(suite.specs ?? []),
    ...(suite.suites ?? []).flatMap(collectSpecs),
  ];
}

/** Every test Playwright would run, as `{ file, title, skipped, ids }`. */
export function readTestsWithPlaywright(frontendDir) {
  const report = listAsJson(frontendDir);
  if (report.errors?.length > 0) {
    // A spec that fails to load would otherwise look like lost coverage.
    throw new Error(
      `Playwright could not list the tests:\n${report.errors.map((e) => e.message).join("\n")}`
    );
  }
  // One spec runs once per project (desktop, mobile, ...); it is one test here.
  return report.suites.flatMap(collectSpecs).map((spec) => ({
    file: spec.file,
    title: spec.title,
    skipped: spec.tests.every((t) => t.expectedStatus === "skipped"),
    ids: scenarioIdsFromTags(spec.tags ?? []),
  }));
}
