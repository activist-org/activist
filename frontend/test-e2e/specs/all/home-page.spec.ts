// SPDX-License-Identifier: AGPL-3.0-or-later
import { runAccessibilityTest } from "~/test-e2e/accessibility/accessibilityTesting";
import { pressControlKey } from "~/test-e2e/actions/keyboard";
import { newSearchModal } from "~/test-e2e/component-objects/SearchModal";
import { expect, test } from "~/test-e2e/global-fixtures";
import { newHomePage } from "~/test-e2e/page-objects/HomePage";
import { logTestPath, withTestStep } from "~/test-e2e/utils/test-traceability";

test.beforeEach(async ({ page }) => {
  await page.goto("/home");
  const { topicsFilter } = newHomePage(page);

  // Home page topics filter requires data aggregation on first load (30-60s in dev mode).
  await expect(topicsFilter).toBeVisible({ timeout: 60000 });
});

test.describe("Home Page", { tag: ["@desktop", "@mobile"] }, () => {
  test(
    "Topics filter should expand or hide on click",
    { tag: ["@H-DISP-01", "@H-INT-01"] },
    async ({ page }, testInfo) => {
      logTestPath(testInfo);

      const { topicsFilter } = newHomePage(page);

      await withTestStep(
        testInfo,
        "Click topics filter to expand",
        async () => {
          await topicsFilter.getByRole("button").click();
          await expect(topicsFilter.getByRole("listbox")).toBeVisible();
        }
      );

      await withTestStep(testInfo, "Click topics filter to hide", async () => {
        await topicsFilter.getByRole("button").click();
        await expect(topicsFilter.getByRole("listbox")).toBeHidden();
      });
    }
  );

  // Keyboard shortcut (Ctrl/Cmd+K) is desktop-only; no mobile entry point in the app.
  test(
    "User can use search modal with CTRL+'K'",
    { tag: "@H-INT-02" },
    async ({ page }, testInfo) => {
      logTestPath(testInfo);

      test.skip(
        testInfo.project?.name === "Mobile Chrome",
        "CTRL+K is a desktop keyboard shortcut"
      );

      const searchModal = newSearchModal(page);

      await withTestStep(
        testInfo,
        "Open search modal with CTRL+K",
        async () => {
          await pressControlKey(page, "K");
          await expect(searchModal.input).toBeVisible();
        }
      );

      await withTestStep(
        testInfo,
        "Perform search and verify results",
        async () => {
          await searchModal.input.fill("test search");
          await expect(searchModal.root).toContainText(
            /no results for: test search/i
          );
        }
      );

      await withTestStep(testInfo, "Close search modal", async () => {
        await searchModal.input.fill("");
        await searchModal.input.press("Escape");
        await expect(searchModal.root).not.toBeAttached({ timeout: 15000 });
      });
    }
  );

  // Note: Check to make sure that this is eventually done for light and dark modes.
  test(
    "Home Page has no detectable accessibility issues",
    { tag: ["@accessibility", "@H-A11Y-01"] },
    async ({ page }, testInfo) => {
      logTestPath(testInfo);

      await withTestStep(
        testInfo,
        "Wait for lang attribute to be set",
        async () => {
          await expect(page.locator("html")).toHaveAttribute(
            "lang",
            /^[a-z]{2}(-[A-Z]{2})?$/
          );
        }
      );

      await withTestStep(testInfo, "Run accessibility scan", async () => {
        const violations = await runAccessibilityTest(
          "Home Page",
          page,
          testInfo
        );
        expect
          .soft(violations, "Accessibility violations found:")
          .toHaveLength(0);

        if (violations.length > 0) {
          // Note: For future implementation.
        }
      });
    }
  );
});
