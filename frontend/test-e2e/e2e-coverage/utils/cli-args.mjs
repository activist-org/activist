// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Flags accepted by `node test-e2e/scripts/e2e-coverage.mjs`.
 */

export const USAGE = `Usage, from frontend/: node test-e2e/scripts/e2e-coverage.mjs [flags]

  (no flags)   compact scenario report
  --uncovered  every gap and the spec path it expects
  --verbose    every row, plus the test() title that counted
  --routes     route table only
  --json       machine readable
  --check      exit 1 when required coverage is below the gate
  --out        also write the report to test-results/
  --help       show this message`;

const FLAGS = {
  "--json": "json",
  "--routes": "routes",
  "--markdown": "routes",
  "--md": "routes",
  "--uncovered": "uncovered",
  "--verbose": "verbose",
  "--full": "verbose",
  "--check": "check",
  "--out": "out",
  "--help": "help",
};

/** Flags that are not recognized are returned in `unknown` so a typo is not silently ignored. */
export function parseArgs(argv) {
  const parsed = {
    json: false,
    routes: false,
    uncovered: false,
    verbose: false,
    check: false,
    out: false,
    help: false,
    unknown: [],
  };
  for (const a of argv) {
    if (FLAGS[a]) parsed[FLAGS[a]] = true;
    else parsed.unknown.push(a);
  }
  return parsed;
}
