// SPDX-License-Identifier: AGPL-3.0-or-later
import { getEnglishText } from "#shared/utils/i18n";
import { MEMBER_AUTH_STATE_PATH } from "~/test-e2e/constants/authPaths";
import { expect, test } from "~/test-e2e/global-fixtures";
import { newOrganizationFAQPage } from "~/test-e2e/page-objects/organization/faq/OrganizationFAQPage";
import {
  MOCK_ORGANIZATION_EMPTY_STATE_ID,
  mockOrganizationDetailPayload,
  routeMockPublicOrganizationDetail,
  sampleFaqEntryForMock,
} from "~/test-e2e/utils/mock-public-organization-detail";
import { logTestPath } from "~/test-e2e/utils/test-traceability";

test.describe(
  "Organization FAQ Empty States",
  { tag: ["@desktop", "@mobile"] },
  () => {
    test(
      "Admin sees the empty state with the create button when no FAQs exist",
      { tag: "@OF-EMPTY-01" },
      async ({ page }, testInfo) => {
        logTestPath(testInfo);
        const faqPage = newOrganizationFAQPage(page);

        await routeMockPublicOrganizationDetail(
          page,
          MOCK_ORGANIZATION_EMPTY_STATE_ID,
          mockOrganizationDetailPayload(MOCK_ORGANIZATION_EMPTY_STATE_ID, {
            faqEntries: [],
          })
        );

        await page.goto(
          `/organizations/${MOCK_ORGANIZATION_EMPTY_STATE_ID}/faq`
        );

        await expect(
          page.getByText(
            getEnglishText(
              "i18n.components.empty_state.message_with_permission"
            )
          )
        ).toBeVisible();
        await expect(faqPage.newFAQButton).toBeVisible();
        await expect(faqPage.faqList).toBeHidden();
      }
    );

    test(
      "Viewer sees the empty state without the create button",
      { tag: ["@member", "@OF-EMPTY-01"] },
      async ({ browser }, testInfo) => {
        logTestPath(testInfo);
        const context = await browser.newContext({
          storageState: MEMBER_AUTH_STATE_PATH,
        });
        const page = await context.newPage();
        const faqPage = newOrganizationFAQPage(page);

        await routeMockPublicOrganizationDetail(
          page,
          MOCK_ORGANIZATION_EMPTY_STATE_ID,
          mockOrganizationDetailPayload(MOCK_ORGANIZATION_EMPTY_STATE_ID, {
            faqEntries: [],
          })
        );

        await page.goto(
          `/organizations/${MOCK_ORGANIZATION_EMPTY_STATE_ID}/faq`
        );

        await expect(
          page.getByText(
            getEnglishText("i18n.components.empty_state.message_no_permission")
          )
        ).toBeVisible();
        await expect(faqPage.newFAQButton).toBeHidden();
        await expect(faqPage.faqList).toBeHidden();

        await context.close();
      }
    );

    test(
      "List is shown and empty state is hidden when FAQs exist",
      { tag: "@OF-EMPTY-01" },
      async ({ page }, testInfo) => {
        logTestPath(testInfo);
        const faqPage = newOrganizationFAQPage(page);

        await routeMockPublicOrganizationDetail(
          page,
          MOCK_ORGANIZATION_EMPTY_STATE_ID,
          mockOrganizationDetailPayload(MOCK_ORGANIZATION_EMPTY_STATE_ID, {
            faqEntries: [sampleFaqEntryForMock()],
          })
        );

        await page.goto(
          `/organizations/${MOCK_ORGANIZATION_EMPTY_STATE_ID}/faq`
        );

        await expect(
          page.getByText(
            getEnglishText(
              "i18n.components.empty_state.message_with_permission"
            )
          )
        ).toBeHidden();
        await expect(
          page.getByText(
            getEnglishText("i18n.components.empty_state.message_no_permission")
          )
        ).toBeHidden();
        await expect(faqPage.faqList).toBeVisible();
      }
    );
  }
);
