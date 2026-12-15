# E2E coverage

This folder checks which behaviors in a hand-written list have an E2E test that claims them with a tag such as `{ tag: "@EF-CRUD-01" }`. It lists the tests with Playwright but never runs them, so no browser or backend is needed. Run it from `frontend/`:

```bash
yarn test:e2e:coverage            # which behaviors have no test yet, grouped by area
yarn test:e2e:coverage --verbose  # also every behavior and the tests that claim it
yarn test:e2e:coverage --new      # record a new behavior: answer three questions, paste one tag
yarn test:e2e:coverage:gate       # fail if a behavior with a test on origin/main has none here
```

For contributors, the guide is [FRONTEND_TESTING.md, Checking E2E coverage](../../../FRONTEND_TESTING.md#checking-e2e-coverage).

## How the code is organized

Each folder is one step, in the order the data flows:

| Path                            | What it does                                                                    |
| ------------------------------- | ------------------------------------------------------------------------------- |
| `catalog/`                      | The list of behaviors: one `c("<id>", "<sentence>")` row each. Data only        |
| `parsers/read-tests.mjs`        | Lists the tests and their tags, with Playwright when it is installed            |
| `parsers/playwright-list.mjs`   | Runs `playwright test --list --reporter=json` and reads the tags                |
| `parsers/source-scan.mjs`       | Fallback without Playwright: scans the spec files as text                       |
| `parsers/scenario-id.mjs`       | Picks catalog ids out of a test's tags                                          |
| `scoring/score.mjs`             | Marks each behavior covered, partial (only skipped tests) or missing            |
| `scoring/compare.mjs`           | Compares two branches: which behaviors lost or gained a test, or were deleted   |
| `scoring/gate.mjs`              | `--check`: reads the base branch, compares, and prints what to fix              |
| `report/terminal.mjs`           | The short summary printed to the terminal                                       |
| `report/render.mjs`             | The full Markdown report saved to `test-results/e2e-coverage-latest.md`         |
| `report/status.mjs`             | Status labels shared by both reports                                            |
| `report/legend.mjs`             | The list of area and kind codes                                                 |
| `new-scenario/prompts.mjs`      | `--new`: asks for a behavior in plain words                                     |
| `new-scenario/write-row.mjs`    | Adds the row to the right catalog file                                          |
| `new-scenario/suggest-spec.mjs` | Points to spec files that already test that area                                |
| `utils/git.mjs`                 | Unpacks another branch's `frontend/` into a temporary folder with `git archive` |
| `utils/paths.mjs`               | Folder and file paths                                                           |
| `coverage.mjs`                  | Entry point: reads the flags and calls the steps above                          |
