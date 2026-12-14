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

- **Added a feature:** run `yarn test:e2e:coverage --new` once per behavior. Commit the rows even without tests; they show as missing until someone writes them, and they never fail the gate.
- **Writing a test:** copy the tag for your scenario from the report's missing table, or run `--new` if it is not listed, and paste the tag onto the test.

See FRONTEND_TESTING.md, Checking E2E coverage, for the id legend and the known limitations.
