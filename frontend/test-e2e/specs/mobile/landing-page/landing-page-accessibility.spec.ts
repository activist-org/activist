// SPDX-License-Identifier: AGPL-3.0-or-later
import { getEnglishText } from "#shared/utils/i18n";
import { runAccessibilityTest } from "~/test-e2e/accessibility/accessibilityTesting";
import { expect, test } from "~/test-e2e/global-fixtures";
import { logTestPath, withTestStep } from "~/test-e2e/utils/test-traceability";

test.describe(
  "Landing Page - Accessibility",
  { tag: ["@mobile", "@unauth"] },
  () => {
    // Override to run without authentication (landing page for unauthenticated users).
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ page, context }) => {
      // Clear all cookies and local storage to ensure completely unauthenticated state.
      await context.clearCookies();
      await page.goto("/en");
      await page.evaluate(() => {
        localStorage.clear();
        sessionStorage.clear();
      });

      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        new RegExp(getEnglishText("i18n.components.landing_splash.header"), "i")
      );
    });

    // MARK: Accessibility

    // Note: Check to make sure that this is eventually done for light and dark modes.
    test(
      "Landing Page has no detectable accessibility issues",
      { tag: ["@accessibility", "@L-A11Y-01"] },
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
            "Landing Page",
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
  }
);
