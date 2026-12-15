// SPDX-License-Identifier: AGPL-3.0-or-later
/* eslint-disable no-console */
/** The `--check` gate: fails when a covered scenario loses its test. */

import { missingByArea } from "../report/terminal.mjs";
import { MIN_COVERED_SCENARIOS } from "./baseline.mjs";

/** Prints the gate result and returns the process exit code. */
export function checkGate(result) {
  const summary = `Required scenarios: ${result.covered}/${result.required} covered (${result.pct}%), gate needs at least ${MIN_COVERED_SCENARIOS} covered.`;
  if (result.covered >= MIN_COVERED_SCENARIOS) {
    console.log(summary);
    if (result.covered > MIN_COVERED_SCENARIOS) {
      console.log(
        `Coverage went up. Set MIN_COVERED_SCENARIOS to ${result.covered} in test-e2e/e2e-coverage/scoring/baseline.mjs to keep it.`
      );
    }
    return 0;
  }
  console.error(["Missing, by area:", "", ...missingByArea(result)].join("\n"));
  console.error(
    `E2E coverage gate failed: a scenario that had a test lost it. ${summary} Re-tag or restore the test, or lower MIN_COVERED_SCENARIOS if the feature was removed.`
  );
  return 1;
}
