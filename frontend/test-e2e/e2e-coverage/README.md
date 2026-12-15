# E2E coverage

This folder scores the E2E suite against a checklist of behaviors, without starting a browser. Run it from `frontend/`:

```bash
yarn test:e2e:coverage            # short summary: missing scenarios by area, with the tag for each
yarn test:e2e:coverage --verbose  # also every scenario, plus the tests that claim it
yarn test:e2e:coverage --new      # add a scenario: answer three questions, paste one tag
yarn test:e2e:coverage:gate       # exits 1 if a covered scenario lost its test
```

| Path                            | What it is                                                           |
| ------------------------------- | -------------------------------------------------------------------- |
| `catalog/`                      | The checklist: one `c("<id>", "<what we promise>")` row per behavior |
| `parsers/spec-tests.mjs`        | Finds every `test()` in the spec files and the ids it is tagged with |
| `scoring/score.mjs`             | Marks each row covered, partial (skipped tests only) or missing      |
| `scoring/baseline.mjs`          | `MIN_COVERED_SCENARIOS`, the one number you edit by hand             |
| `scoring/gate.mjs`              | `--check`: fails when a covered scenario loses its test              |
| `report/terminal.mjs`           | The short summary printed to the terminal                            |
| `report/render.mjs`             | The full Markdown report saved to `test-results/`                    |
| `report/status.mjs`             | Status labels shared by both reports                                 |
| `report/legend.mjs`             | The list of area and kind codes                                      |
| `new-scenario/prompts.mjs`      | `--new`: asks for a scenario in plain words                          |
| `new-scenario/write-row.mjs`    | Adds the row to the right catalog file                               |
| `new-scenario/suggest-spec.mjs` | Points to spec files that already test that area                     |
| `utils/paths.mjs`               | Folder and file paths                                                |
| `coverage.mjs`                  | Entry point: reads the flags and calls the steps above               |

## Adding a scenario

- **Added a feature:** run `yarn test:e2e:coverage --new` once per behavior. Commit the rows even without tests; they show as missing until someone writes them, and they never fail the gate.
- **Writing a test:** copy the tag for your scenario from the report's missing table, or run `--new` if it is not listed, and paste the tag onto the test.

See FRONTEND_TESTING.md, Checking E2E coverage, for the id legend and the known limitations.
