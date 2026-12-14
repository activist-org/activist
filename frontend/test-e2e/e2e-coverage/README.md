# E2E coverage

This folder scores the E2E suite against a checklist of behaviors, without starting a browser. Run it from `frontend/`:

```bash
yarn test:e2e:coverage            # summary and missing scenarios, with the tag for each
yarn test:e2e:coverage --verbose  # every scenario, plus the tests that claim it
yarn test:e2e:coverage --new      # add a scenario: answer three questions, paste one tag
yarn test:e2e:coverage:gate       # exits 1 if a covered scenario lost its test
```

| Path           | What it is                                                           |
| -------------- | -------------------------------------------------------------------- |
| `catalog/`     | The checklist: one `c("<id>", "<what we promise>")` row per behavior |
| `coverage.mjs` | Reads the spec files, scores the rows, prints the report             |

## Adding a scenario

1. Run `yarn test:e2e:coverage --new` and answer the three questions.
2. Paste the tag it prints onto the test that proves the scenario.

To cover a scenario that is already listed, copy its tag from the report's missing table.

See FRONTEND_TESTING.md, Checking E2E coverage, for the id legend and the known limitations.
