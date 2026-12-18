// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Canonical E2E for the shared “list composable” failure pattern: GET list fails →
 * toast + EmptyState (same UX as a true empty catalog). See p0-e2e-tests-to-write.md §4.
 */
import type { Page } from "@playwright/test";

import { expect, test } from "~/test-e2e/global-fixtures";
import { logTestPath } from "~/test-e2e/utils/test-traceability";

/** Public list endpoint used by `listEvents` (`withoutAuth: true` → /api/public). */
const EVENTS_LIST_ROUTE = "**/api/public/events/events**";

const errorToasts = (page: Page) =>
  page.locator('[data-sonner-toast][data-type="error"]');

test.describe(
  "Events list API — errors and empty catalog",
  { tag: ["@desktop", "@mobile"] },
  () => {
    test.afterEach(async ({ page }) => {
      await page.unrouteAll();
    });

    test(
      "List API failure shows error toast and empty state",
      { tag: "@E-EMPTY-01" },
      async ({ page }, testInfo) => {
        logTestPath(testInfo);

        await page.route(EVENTS_LIST_ROUTE, async (route) => {
          if (route.request().method() !== "GET") {
            await route.continue();
            return;
          }
          await route.fulfill({
            status: 500,
            contentType: "application/json",
            body: JSON.stringify({
              detail: "E2E: events list request failed.",
            }),
          });
        });

        await page.goto("/events?view=list");
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          /events/i
        );

        const toast = errorToasts(page).first();
        await expect(toast).toBeVisible({ timeout: 15000 });
        await expect(toast).toContainText(/E2E: events list request failed/i);

        await expect(page.getByTestId("empty-state")).toBeVisible({
          timeout: 15000,
        });
      }
    );

    test(
      "Successful empty list shows empty state without error toast",
      { tag: "@E-EMPTY-03" },
      async ({ page }, testInfo) => {
        logTestPath(testInfo);

        await page.route(EVENTS_LIST_ROUTE, async (route) => {
          if (route.request().method() !== "GET") {
            await route.continue();
            return;
          }
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              count: 0,
              next: null,
              previous: null,
              results: [],
            }),
          });
        });

        await page.goto("/events?view=list");
        await expect(page.getByRole("heading", { level: 1 })).toHaveText(
          /events/i
        );

        await expect(page.getByTestId("empty-state")).toBeVisible({
          timeout: 15000,
        });

        await expect(errorToasts(page)).toHaveCount(0);
      }
    );
  }
);
