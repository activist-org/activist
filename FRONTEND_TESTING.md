<a id="top"></a>

# Frontend Testing

## Contents

- [End to End Tests](#end-to-end-tests)
  - [What to Test](#what-to-test)
  - [Where to Write Tests](#where-to-write-tests)
  - [Best Practices](#best-practices)
  - [Flaky Tests](#flaky-tests)
  - [Checking E2E coverage](#checking-e2e-coverage)
    - [If you added or changed a feature](#if-you-added-or-changed-a-feature)
    - [If you are writing tests](#if-you-are-writing-tests)
    - [How to run the report](#how-to-run-the-report)
    - [What covered, partial, and missing mean](#what-covered-partial-and-missing-mean)
    - [How to read an id](#how-to-read-an-id)
    - [Known limitations](#known-limitations)
- [Component and Unit Tests](#component-and-unit-tests)

## End to End Tests

End to End Tests (E2E) are used to ensure that the whole application (frontend, backend, database, etc.) functions together correctly. E2E tests are very useful, but they have some important drawbacks:

1. They are slow
2. They are more vulnerable to intermittent timeout errors

### What to test

Not every test belongs in the E2E test suite. Tests that should go in the E2E test suite include:

1. Testing full user stories such as:
    - Creating an account
    - Creating or deleting an event, organization, etc
2. Testing UI functions that make network requests such as:
    - UI components that fetch data from our backend when they render
3. Testing features that only work in a full browser such as:
    - Switching the color theme
    - Putting a url in the user's clipboard
4. Browser-specific bugs

<sub><a href="#top">Back to top.</a></sub>

### Where to write tests

Write your tests under `frontend/test-e2e/specs`. Inside this folder are more folders based on the environment the tests are meant to run in:

- `desktop` for tests that run in desktop environments
- `mobile` for mobile environments
- `all` for tests that run in both mobile and desktop environments

While the folders are organized this way for convenience, if you are writing a new test suite you will need to use tags to tell playwright which environments to run the suite in. This is done in the describe block:

```typescript
// A test suite in the "all" folder:
test.describe("Home Page", { tag: ["@desktop", "@mobile"] }, () => {
  // Tests in here will run in both desktop and mobile environments.
});

// A test suite in the "desktop" folder:
test.describe("Home Page", { tag: ["@desktop"] }, () => {
  // Tests in here will only run on desktop environments.
});
```

<sub><a href="#top">Back to top.</a></sub>

### Best Practices

We recommend following [playwright's best practices](https://playwright.dev/docs/best-practices) and locating UI elements by their accessible names when possible.

#### Avoid complicated design patterns

We want the E2E test suite to be as easy to read as possible. That means most of the logic of a test should be in the test itself, and not hidden in classes or methods.

#### 1. Use component objects

Instead of building large page objects that do everything, we recommend creating small component objects:

- Most component objects should be simple Javascript objects created with a factory function such as [ThemeMenu.ts](frontend/test-e2e/component-objects/ThemeMenu.ts)
- In rare occasions where a component requires more complicated code, you may use a class such as [SidebarLeft.ts](frontend/test-e2e/component-objects/SidebarLeft.ts)
- Use component objects directly in your tests instead of combining them into larger objects

> [!NOTE]
> You may notice we do have a page-objects directory, but the objects in there are written just like component-objects.

#### 2. Code reuse

Avoiding complicated patterns means there will be more duplicate code in the E2E tests. This is fine and preferable to code that difficult to read. However, if there are sequences of user actions you want to re-use between tests, we recommend using simple functions:

The steps to do this are:

1. Wrap the lines from your test that you want to re-use in a function
2. Move that function into a file in `frontend/test-e2e/actions` and name it based on the action being performed
3. Import the function into the test files where you use it

<sub><a href="#top">Back to top.</a></sub>

### Flaky Tests

A test is flaky when it fails intermittently without any change to the code under test. Because E2E tests share a live database and run with `fullyParallel: true` (two workers in CI), the most common causes are:

1. **Shared mutable state** — asserting on a total count of items (e.g. FAQ cards, images) when a parallel test may be adding or removing items on the same record at the same time.
2. **Timing / network delays** — a page assertion fires before an async operation (API refetch, cache invalidation, Vue reactivity propagation) has completed.
3. **Test pollution across runs** — a previous test run left data in the database that changes the starting state of the next run.
4. **Ambiguous or unstable selectors** — using `.nth(index)` on dynamic lists, CSS class selectors on third-party components that clone DOM nodes (e.g. Swiper loop mode), or role selectors that match more elements than intended.
5. **CSS transitions and animations** — an element is present in the DOM and passes `toBeVisible()` before it has finished animating into an interactive state.

#### Protocol when you encounter a flaky test

1. **Reproduce it** — run the spec file in isolation with `--repeat-each=5` to confirm it fails non-deterministically:
   ```bash
   yarn playwright test path/to/spec.ts --repeat-each=5
   ```

2. **Identify the cause** — check whether the failure is due to shared state, timing, selector instability, or database pollution (see causes above).

3. **Fix the root cause** — prefer targeted fixes over workarounds:
   - Replace total-count assertions with assertions scoped to the specific element your test owns.
   - Use `page.request` in `beforeEach` to purge relevant data via the API before the test runs, guaranteeing a clean starting state. Call `page.reload({ waitUntil: "networkidle" })` afterwards so the page reflects the purged state before assertions read it.
   - Intercept the relevant API response with `page.waitForResponse()` before asserting on its effects, rather than relying on a fixed timeout or `waitForLoadState`.
   - Use `toHaveCount()` or `toBeVisible()` with an adequate timeout instead of `waitForTimeout()`.
   - Scope locators to a specific container (`.locator()`, `.filter()`) to avoid matching elements in unintended parts of the page or in framework-generated clones.

4. **Tag as `@flaky-<issue-number>` only as a temporary measure** — if a fix requires significant work and the flakiness is blocking a merge, open a GitHub issue to track it, then tag the test with the issue number to skip it in CI:
   ```typescript
   test("User can do something @flaky-1234", async ({ page }) => { ... });
   ```
   The `@flaky-<issue-number>` tag causes the test to be skipped in CI (`testIgnore` in `playwright.config.mts`) but it still runs locally. The issue number in the tag makes the tracking issue discoverable from the code and prevents flaky tests from being left skipped indefinitely without a record.

#### Writing parallel-safe assertions

Because tests within the same `test.describe` block may run concurrently, avoid asserting on global state that other tests can modify:

```typescript
// Fragile: total count is affected by parallel tests adding their own items.
await expect.poll(() => page.getByTestId("faq-card").count()).toBe(initialCount);

// Robust: assert only on the specific item this test created/deleted.
await expect(page.getByTestId("faq-card").filter({ hasText: myQuestion })).toHaveCount(0);
```

When a test mutates data and must assert on the server response, wait for the specific response rather than relying on load state or a fixed delay:

```typescript
// Fragile: waitForLoadState fires when the HTML is ready, not when the API responds.
await confirmButton.click();
await page.waitForLoadState("domcontentloaded");
await expect(myCard).not.toBeVisible();

// Robust: wait for the DELETE response, then assert.
const deleteResponse = page.waitForResponse(
  (res) => res.request().method() === "DELETE" && res.url().includes("/my-resource/"),
  { timeout: 10000 }
);
await confirmButton.click();
await deleteResponse;
await expect(myCard).not.toBeVisible();
```

<sub><a href="#top">Back to top.</a></sub>

### Checking E2E coverage

"Coverage" here does not just mean a test opened a page. It means a test proved a specific behavior works, like "a member cannot delete a question." Opening the FAQ page proves nothing about that on its own.

The checklist of behaviors lives in [`frontend/test-e2e/e2e-coverage/catalog/`](frontend/test-e2e/e2e-coverage/catalog/). Each line is one promise:

```js
c("EF-PERM-02", "Member cannot delete a question"),
//  id            what we promise
```

Write the promise as a plain sentence about what a user can do or see, such as "An admin can add, edit and delete FAQ entries", not "Full CRUD". Someone new to the code should understand it without opening a test.

A test keeps that promise by carrying the id as a tag:

```ts
test("Member cannot delete a question", { tag: "@EF-PERM-02" }, async ({ page }) => {
  // ...
});
```

See the checklist from `frontend/`:

```bash
yarn test:e2e:coverage
```

#### If you added or changed a feature

You do not have to write the E2E tests yourself, but please record what the feature should do, so the gap is visible to whoever writes them. From `frontend/`, run this once per behavior:

```bash
yarn test:e2e:coverage --new
```

It asks which page the behavior is on, what kind of test would prove it, and what it should do, in one sentence. For a page that is not listed yet, pick **A new area not listed here** and it asks for a name and a short code. It then adds the row and prints a tag:

```text
Added to test-e2e/e2e-coverage/catalog/events.mjs:
  c("EF-PERM-02", "Member cannot delete a question"),

Paste this on the test that proves it:
  { tag: "@EF-PERM-02" }
```

- **You wrote a test for it:** paste the tag onto that test.
- **You did not:** commit the row anyway. It shows as missing in every report until someone writes the test. The percentage drops, but the gate does not fail, so recording a gap never blocks your pull request.
- **You removed a feature:** delete its rows. If some of them were covered, the gate fails and tells you to lower `MIN_COVERED_SCENARIOS` in `scoring/baseline.mjs`; do that in the same pull request.

#### If you are writing tests

1. Run `yarn test:e2e:coverage` and look at **Missing scenarios**. Each row shows the tag to add, so you never work out an id by hand.
2. Paste the tag onto the test that proves the row. A test that already has a tag takes a list: `{ tag: ["@accessibility", "@EA-A11Y-01"] }`.
3. Testing something that is not listed? Run `yarn test:e2e:coverage --new` first, then paste the tag it prints.
4. Run `yarn test:e2e:coverage:gate`. When coverage went up, it prints the new value for `MIN_COVERED_SCENARIOS`. Set it in the same pull request so the new coverage is protected.

If a test carries a tag with no row, or a code that does not exist, the report stops and says what to fix. If you know the codes, skip the questions with `yarn test:e2e:coverage --new EF-PERM "Member cannot delete a question"`. To run only the tests behind one scenario: `yarn playwright test --grep @EF-PERM-02`.

Use `c("<id>", "<name>", { required: false, reason: "<why it cannot be tested yet>" })` to list a known gap without it counting toward the percentage. The reason is required and appears in the report. Remove the row if the behavior no longer exists.

Gaps in the numbers, such as `E-INT-03` missing between `E-INT-02` and `E-INT-04`, are normal: removed rows leave them behind, and the remaining rows keep their ids so the tags in tests stay valid.

#### How to run the report

```bash
yarn test:e2e:coverage            # short summary: missing scenarios by area, with their tags
yarn test:e2e:coverage --verbose  # also every scenario, plus the tests that claim it
yarn test:e2e:coverage --new      # add a scenario, guided
yarn test:e2e:coverage:gate       # exits 1 if a covered scenario lost its test
yarn test:e2e:coverage --help     # flags and the full list of area and kind codes
```

The terminal shows a short summary. Every run also saves the full Markdown report to `test-results/e2e-coverage-latest.md` (git ignored): missing scenarios by area, deferred scenarios with their reasons, breakdowns by kind and area, and every scenario in a collapsible section per area, with links to the spec files. The report reads source files only: no browser, backend, or session is needed.

The `ci_frontend_static_analysis` workflow runs the gate on every pull request that touches `frontend/`, and adds the full report to the job summary.

#### What covered, partial, and missing mean

| Result | What happened |
|--------|----------------|
| **covered** | A test that runs is tagged with the scenario's id |
| **partial** | Every test tagged with it is `skip` or `fixme` |
| **missing** | No test is tagged with it |

#### How to read an id

The id is a short label, not a secret code. `EF-PERM-01` means:

| Part | Value | Meaning |
|------|-------|---------|
| Area | `EF` | Event FAQ |
| Kind of test | `PERM` | Permissions (who can see or click what) |
| Number | `01` | First permissions case on that page |

You do not need to memorize the codes: `--new` asks in plain words, the report's breakdown tables spell out each code, and `--help` lists them all. Common kinds:

| Code | In plain words |
|------|----------------|
| `DISP` | The page loads and you can see the main content |
| `NAV` | Clicking a tab or link takes you to the right place |
| `CRUD` | Create, edit, and delete work |
| `VAL` | Bad form input shows an error |
| `PERM` | The right roles see the right buttons |
| `A11Y` | Accessibility scan (axe) |

#### Known limitations

> [!NOTE]
> This system is hand-authored and self-declared. It catches obvious gaps, it does not guarantee test quality.

- **The percentage is of the listed scenarios, not of the app.** A behavior nobody added to the catalog counts for nothing either way.
- **A tag is a claim.** Nothing checks that a tagged test really proves its scenario. Run with `--verbose`, or open an area in the saved report, to see which tests claim each row, and review tags like any other code.
- **New behavior needs a row added by hand.** The report cannot tell that new code arrived without a scenario.
- **Stale rows need manual cleanup.** If a feature is removed or reshaped, its row stays missing until someone deletes or updates it.
- **The gate guards covered scenarios, not the percentage.** It fails when the number of covered scenarios drops below `MIN_COVERED_SCENARIOS` in `scoring/baseline.mjs`, for example because a tagged test was deleted or skipped. Recording a new gap lowers the percentage but never fails the gate, so nobody is punished for writing down what is untested. When coverage goes up, the gate prints the new number to set. `required: false` rows list known gaps without counting against the percentage; they are not reviewed on any schedule.

<sub><a href="#top">Back to top.</a></sub>

## Component and Unit Tests

For component and unit tests we are using Vitest and Vue Testing Library. For a general overview on how to write these tests, see the documentation for the [Testing Library Frameworks](https://testing-library.com/docs/).

Nuxt also has [testing guide](https://nuxt.com/docs/getting-started/testing#%EF%B8%8F-helpers) for Nuxt's additional testing tools.

> [!IMPORTANT]
> There are some important differences between how we recommend writing tests and the Nuxt guide. The recommendations for this project are below:

### 1. Write tests in the `frontend/test` directory:

This directory's structure should mirror the frontend directory structure as a whole. If the corresponding directory for the component you are testing does not exist in `frontend/test` yet, please create one and add your new test there.

### 2. Use the render method in `frontend/test/render.ts`.

This render method has been customized to allow our major Nuxt plugins to work in the Vitest environment. If you are curious you can check [render.ts](frontend/test/render.ts) and [setup.ts](frontend/test/render.ts) in the `frontend/test` directory to see how this works.

### 3. Avoid using mocking when possible:

The Nuxt guide recommends a classic approach to testing where you mock every dependency in the component / function you are testing. This approach has some serious drawbacks: it can make it harder to refactor code and maintain tests over time.

We recommend using mocking for dependencies that are unreliable and/or slow, like network requests. You can find a more in-depth explanation on the pros and cons of mocking on [Martin Fowler's blog](https://martinfowler.com/articles/mocksArentStubs.html).

**Mocks we do recommend:**

* We provide a global mock for `useColorMode`. This is necessary because `useColorMode` currently does not work in Vitest. See example use in [useColor.spec.ts](frontend/test/composables/useColor.spec.ts).
* Nuxt provides a `registerEndpoint` function to mock network requests. See example use in [sign-in.spec.ts](frontend/test/pages/auth/sign-in.spec.ts).

### 4. Mocking Composables

When testing components or composables that use Nuxt composables (like `useRoute`, `useRouter`, `useLocalePath`, `useAuth`, etc.), we use a factory-based mocking approach to make test dependencies explicit and maintainable.

#### Factory Functions

All composable mock factories are located in [`frontend/test/mocks/composableMocks.ts`](frontend/test/mocks/composableMocks.ts). These factories allow tests to explicitly define their mock needs using reusable functions.

**Available factories:**
- `createUseRouteMock()` - For mocking `useRoute()`
- `createUseRouterMock()` - For mocking `useRouter()`
- `createUseLocalePathMock()` - For mocking `useLocalePath()`
- `createUseAuthMock()` - For mocking `useAuth()`
- `createUseUserMock()` - For mocking `useUser()`
- `createUseDeviceMock()` - For mocking `useDevice()`
- `createUseColorModeSpy()` - For mocking `useColorMode()` (returns a spy function)
- `createUseSidebarSpy()` - For mocking `useSidebar()` (returns a spy function)
- And more...

#### Mocking Patterns

We use five main patterns for mocking composables:

##### Pattern 1: Use Auto-Mock (Default Behavior)

When a composable doesn't affect your test behavior, you can rely on the automatic `{}` mock provided by `setupAutoImportMocks()`. This is the simplest approach and requires no explicit setup.

**When to use:** The composable is used by the component but doesn't affect test assertions.

**Example:**
```typescript
// No explicit mock needed - auto-mock {} is sufficient.
describe("MyComponent", () => {
  it("renders correctly", async () => {
    await render(MyComponent);
    // Component uses useRoute() internally, but test doesn't check route behavior.
  });
});
```

##### Pattern 2: Import Factory and Use It

When you need specific return values but don't need to track calls, use the factory functions directly.

**When to use:** You need specific mock data (e.g., route params, user data) but don't need to verify calls.

**Example:**
```typescript
import { createUseRouteMock } from "../../mocks/composableMocks";

// Set up useRoute with specific params.
globalThis.useRoute = createUseRouteMock(
  { id: "123" },        // params
  { filter: "active" }, // query
  "/events/123",        // path
  "events-id"           // name (optional)
);

describe("MyComponent", () => {
  it("displays event ID from route", async () => {
    await render(MyComponent);
    expect(screen.getByText("123")).toBeTruthy();
  });
});
```

**Real example:** See [ModalBase.spec.ts](frontend/test/components/modal/ModalBase.spec.ts)

##### Pattern 3: Override with Spy for Call Tracking

When you need to verify that a composable was called with specific arguments, use `vi.stubGlobal()` with a spy function.

**When to use:** You need to assert that a composable was called with specific parameters.

**Example:**
```typescript
import { beforeEach, describe, expect, it, vi } from "vitest";

describe("BtnRouteInternal", () => {
  const mockLocalePath = vi.fn((path: string) => `/en${path}`);

  beforeEach(() => {
    vi.stubGlobal("useLocalePath", () => mockLocalePath);
    mockLocalePath.mockClear();
  });

  it("calls useLocalePath with correct path", async () => {
    await render(BtnRouteInternal, { props: { linkTo: "/test" } });
    expect(mockLocalePath).toHaveBeenCalledWith("/test");
  });
});
```

**Real example:** See [BtnRouteInternal.spec.ts](frontend/test/components/btn/route/BtnRouteInternal.spec.ts)

##### Pattern 4: Use mockImplementation() on Spy Functions

When a composable is set up as a spy function in `setup.ts` (like `useColorMode`), you can use `mockImplementation()` to change return values per test.

**When to use:** You need different return values for different test cases, and the composable is already set up as a spy.

**Example:**
```typescript
describe("useColor", () => {
  it("handles light mode", () => {
    globalThis.useColorModeMock.mockImplementation(() => ({
      preference: "light",
      value: "light",
    }));

    const { getColorModeImages } = useColor();
    expect(getColorModeImages("/path/to/image")).toEqual("/path/to/image_light.png");
  });

  it("handles dark mode", () => {
    globalThis.useColorModeMock.mockImplementation(() => ({
      preference: "dark",
      value: "dark",
    }));

    const { getColorModeImages } = useColor();
    expect(getColorModeImages("/path/to/image")).toEqual("/path/to/image_dark.png");
  });
});
```

**Real example:** See [useColor.spec.ts](frontend/test/composables/useColor.spec.ts)

##### Pattern 5: Set Defaults in beforeEach, Override Per-Test

Combine factory functions in `beforeEach` with per-test overrides when needed.

**When to use:** Most tests need the same mock, but some tests need different values.

**Example:**
```typescript
import { createUseRouteMock } from "../../mocks/composableMocks";

describe("MyComponent", () => {
  beforeEach(() => {
    // Default setup for most tests.
    globalThis.useRoute = createUseRouteMock({}, {}, "/default");
  });

  it("handles default route", async () => {
    await render(MyComponent);
    // Uses default mock.
  });

  it("handles specific route params", async () => {
    // Override for this specific test.
    globalThis.useRoute = createUseRouteMock({ id: "456" }, {}, "/specific");
    await render(MyComponent);
    // Uses specific mock.
  });
});
```

#### Decision Guide

**Which pattern should I use?**

1. **Pattern 1 (Auto-mock)**: Composable doesn't affect test behavior
2. **Pattern 2 (Factory)**: Need specific mock data, no call tracking needed
3. **Pattern 3 (Spy)**: Need to verify composable was called with specific args
4. **Pattern 4 (mockImplementation)**: Composable is already a spy, need different values per test
5. **Pattern 5 (beforeEach + override)**: Most tests share defaults, some need overrides

#### Best Practices

- **Make dependencies explicit**: If a composable affects your test, explicitly mock it using a factory
- **Use factories for reusability**: Import from `composableMocks.ts` rather than creating inline mocks
- **Keep it simple**: Use Pattern 1 when defaults are sufficient
- **Document your choice**: Add a comment explaining why you chose a specific pattern if it's not obvious

#### Infrastructure-Dependent Mocks

Some composables are set up globally in `setup.ts` because they require infrastructure setup:
- `useI18n` - Requires i18n instance
- `useColorMode` - Set up as spy for per-test overrides
- `useSidebar` - Set up as spy for per-test overrides
- `useAuthState` - Requires global data reference

These don't need explicit setup in individual tests unless you need to override their behavior.

<sub><a href="#top">Back to top.</a></sub>
