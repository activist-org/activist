# E2E coverage

This folder scores the E2E suite against a checklist of behaviors, without starting a browser. Run it from `frontend/`:

```bash
yarn test:e2e:coverage            # summary and missing scenarios
yarn test:e2e:coverage --verbose  # every scenario, plus the tests that claim it
yarn test:e2e:coverage:gate       # exits 1 if coverage drops below 90%
```

| Path           | What it is                                                           |
| -------------- | -------------------------------------------------------------------- |
| `catalog/`     | The checklist: one `c("<id>", "<what we promise>")` row per behavior |
| `coverage.mjs` | Reads the spec files, scores the rows, prints the report             |

## Adding a scenario

1. Add a `c("EF-PERM-02", "...")` row to the matching file in `catalog/`.
2. Put `{ tag: "@EF-PERM-02" }` on the test that proves it.
3. Run `yarn test:e2e:coverage`. The row is listed as missing until a test carries its id.

See FRONTEND_TESTING.md, Checking E2E coverage, for the id legend and the known limitations.
