// SPDX-License-Identifier: AGPL-3.0-or-later
import { runAccessibilityTest } from "~/test-e2e/accessibility/accessibilityTesting";
import { navigateToEventSubpage } from "~/test-e2e/actions/navigation";
import { expect, test } from "~/test-e2e/global-fixtures";
import { newEventPage } from "~/test-e2e/page-objects/event/EventPage";
import { ensureMinimumFAQs } from "~/test-e2e/utils/faq-helpers";
import { logTestPath, withTestStep } from "~/test-e2e/utils/test-traceability";

test.beforeEach(async ({ page }) => {
  // Use shared navigation function that automatically detects platform and uses appropriate navigation.
  await navigateToEventSubpage(page, "faq");
});

test.describe("Event FAQ Page", { tag: ["@desktop"] }, () => {
  // MARK: Accessibility

  test(
    "Event FAQ Page has no detectable accessibility issues",
    { tag: "@EF-A11Y-01" },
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
          "Event FAQ Page",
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

  // MARK: CRUD Operations

  test(
    "User can manage FAQ entries (CREATE, UPDATE, DELETE)",
    { tag: "@EF-CRUD-01" },
    async ({ page }) => {
      const eventPage = newEventPage(page);
      const { faqPage } = eventPage;

      await page.waitForLoadState("domcontentloaded");

      await expect(faqPage.faqCards.first().or(faqPage.emptyState)).toBeVisible(
        {
          timeout: 15000,
        }
      );

      // Generate unique content for this test run.
      const timestamp = Date.now();
      const newQuestion = `Test FAQ Question ${timestamp}`;
      const newAnswer = `This is a test FAQ answer created at ${timestamp}.`;
      const updatedQuestion = `Updated FAQ Question ${timestamp}`;
      const updatedAnswer = `This is an updated FAQ answer at ${timestamp}.`;

      // MARK: Create

      const initialFaqCount = await faqPage.getFAQCount();

      // Verify new FAQ button is visible and functional.
      await expect(faqPage.newFAQButton).toBeVisible();
      await expect(faqPage.newFAQButton).toBeEnabled();

      // Click the new FAQ button.
      await faqPage.newFAQButton.click();

      // Verify modal opens.
      await expect(faqPage.faqModal).toBeVisible();

      // Verify form elements are present.
      const questionInput = faqPage.faqQuestionInput(faqPage.faqModal);
      const answerInput = faqPage.faqAnswerInput(faqPage.faqModal);
      const submitButton = faqPage.faqSubmitButton(faqPage.faqModal);

      await expect(questionInput).toBeVisible();
      await expect(answerInput).toBeVisible();
      await expect(submitButton).toBeVisible();

      // Fill in the form.
      await questionInput.fill(newQuestion);
      await answerInput.fill(newAnswer);

      // Verify form fields contain the entered text.
      await expect(questionInput).toHaveValue(newQuestion);
      await expect(answerInput).toHaveValue(newAnswer);

      // Register listener before click so it captures the response even if
      // the request resolves before the await below.
      const createFaqResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "POST" &&
          /\/events\/event_faqs/i.test(new URL(res.url()).pathname),
        { timeout: 20000 }
      );

      // Submit the form.
      await submitButton.click();

      const createRes = await createFaqResponse;
      expect(
        [200, 201].includes(createRes.status()),
        `POST event FAQ expected 200 or 201, got ${createRes.status()}`
      ).toBe(true);

      // Wait for modal to close.
      await expect(faqPage.faqModal).not.toBeVisible();

      // Verify the new FAQ appears on the page (don't check exact count as there may be existing FAQs).
      const newFaqCard = faqPage.faqCards.filter({ hasText: newQuestion });
      await expect(newFaqCard).toBeVisible();

      // Verify FAQ count increased by checking that our FAQ exists.
      const afterCreateCount = await faqPage.getFAQCount();
      expect(afterCreateCount).toBeGreaterThanOrEqual(initialFaqCount + 1);

      // Expand and verify the answer.
      const disclosureButton = newFaqCard.getByTestId("faq-disclosure-button");
      await disclosureButton.click();

      const answerElement = newFaqCard.getByTestId("faq-answer");
      await expect(answerElement).toBeVisible();
      await expect(answerElement).toContainText(newAnswer);

      // MARK: Update

      // Edit the FAQ we just created.
      const editButton = newFaqCard.getByTestId("faq-edit-button");
      await editButton.click();

      // Verify edit modal opens.
      await expect(faqPage.editFAQModal).toBeVisible();

      // Get form elements for editing.
      const editQuestionInput = faqPage.faqQuestionInput(faqPage.editFAQModal);
      const editAnswerInput = faqPage.faqAnswerInput(faqPage.editFAQModal);
      const editSubmitButton = faqPage.faqSubmitButton(faqPage.editFAQModal);

      // Clear and fill with updated content.
      await editQuestionInput.clear();
      await editQuestionInput.fill(updatedQuestion);
      await editAnswerInput.clear();
      await editAnswerInput.fill(updatedAnswer);

      // Verify updated content.
      await expect(editQuestionInput).toHaveValue(updatedQuestion);
      await expect(editAnswerInput).toHaveValue(updatedAnswer);

      // Register listener before click so it captures the response even if
      // the request resolves before the await below.
      const updateFaqResponse = page.waitForResponse(
        (res) =>
          (res.request().method() === "PATCH" ||
            res.request().method() === "PUT") &&
          /\/events\/event_faqs\//i.test(new URL(res.url()).pathname),
        { timeout: 20000 }
      );

      // Submit the edit.
      await editSubmitButton.click();

      const updateRes = await updateFaqResponse;
      expect(
        [200, 204].includes(updateRes.status()),
        `PATCH event FAQ expected 200 or 204, got ${updateRes.status()}`
      ).toBe(true);

      // Wait for modal to close.
      await expect(faqPage.editFAQModal).not.toBeVisible();
      await page.waitForLoadState("domcontentloaded");

      // Verify the updated FAQ appears on the page.
      const updatedFaqCard = faqPage.faqCards.filter({
        hasText: updatedQuestion,
      });
      await expect(updatedFaqCard).toBeVisible();

      // Verify old question is gone.
      await expect(
        faqPage.faqCards.filter({ hasText: newQuestion })
      ).not.toBeVisible();

      // Expand and verify the updated answer.
      const updatedDisclosureButton = updatedFaqCard.getByTestId(
        "faq-disclosure-button"
      );
      const isExpanded = await updatedFaqCard
        .getByTestId("faq-answer")
        .isVisible();
      if (!isExpanded) {
        await updatedDisclosureButton.click();
      }

      const updatedAnswerElement = updatedFaqCard.getByTestId("faq-answer");
      await expect(updatedAnswerElement).toBeVisible();
      await expect(updatedAnswerElement).toContainText(updatedAnswer);

      // MARK: Delete

      // Delete the FAQ we created and edited.
      const deleteButton = updatedFaqCard.getByTestId("faq-delete-button");
      await expect(deleteButton).toBeVisible({ timeout: 10000 });
      await deleteButton.click();

      // Verify confirmation modal opens.
      const confirmationModal = page.locator("#modal").first();
      await expect(confirmationModal).toBeVisible({ timeout: 15000 });

      // Confirm deletion. ModalAlert does not await the parent's async delete handler, so the
      // dialog can close before DELETE + refetch finish — wait on the API response, then poll UI.
      const confirmButton = confirmationModal.getByRole("button", {
        name: /confirm|yes|delete/i,
      });
      const deleteFaqResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "DELETE" &&
          /\/events\/event_faqs\//i.test(new URL(res.url()).pathname),
        { timeout: 20000 }
      );
      await confirmButton.click();
      const deleteRes = await deleteFaqResponse;
      expect(
        [200, 204].includes(deleteRes.status()),
        `DELETE event FAQ expected 200 or 204, got ${deleteRes.status()}`
      ).toBe(true);

      await expect(confirmationModal).not.toBeVisible();
      await page.waitForLoadState("domcontentloaded");

      // Assert on our specific FAQ only — total count is unreliable under fullyParallel
      // because the "view and interact" test runs concurrently and may add FAQ cards.
      await expect(
        faqPage.faqCards.filter({ hasText: updatedQuestion })
      ).toHaveCount(0, { timeout: 20000 });
    }
  );

  // MARK: View and Interact

  test(
    "User can view and interact with FAQ entries",
    { tag: "@EF-DISP-01" },
    async ({ page }) => {
      const eventPage = newEventPage(page);
      const { faqPage } = eventPage;

      await page.waitForLoadState("domcontentloaded");

      // Ensure at least 2 FAQs exist so view/interact assertions have stable data.
      await ensureMinimumFAQs(page, faqPage, 2);

      await expect(faqPage.faqCards.first()).toBeVisible();
      await page.waitForLoadState("domcontentloaded");

      const faqCount = await faqPage.getFAQCount();
      expect(faqCount).toBeGreaterThanOrEqual(2);

      // Verify FAQ list and elements are visible.
      await expect(faqPage.faqList).toBeVisible();
      await expect(faqPage.faqCards.first()).toBeVisible();

      const firstFAQCard = faqPage.getFAQCard(0);
      const firstFAQQuestion = faqPage.getFAQQuestion(0);
      const firstFAQDragHandle = faqPage.getFAQDragHandle(0);
      const firstFAQEditButton = faqPage.getFAQEditButton(0);

      await expect(firstFAQCard).toBeVisible();
      await expect(firstFAQQuestion).toBeVisible();
      await expect(firstFAQQuestion).toContainText(/.+/);
      await expect(firstFAQDragHandle).toBeVisible();
      await expect(firstFAQEditButton).toBeVisible();

      // Test expand/collapse functionality.
      const isInitiallyExpanded = await faqPage.isFAQExpanded(0);
      expect(isInitiallyExpanded).toBe(false);

      await faqPage.expandFAQ(0);
      await expect(faqPage.getFAQAnswer(0)).toBeVisible();

      const answer = faqPage.getFAQAnswer(0);
      await expect(answer).toBeVisible();
      await expect(answer).toContainText(/.+/);

      await faqPage.expandFAQ(0);
      await expect(faqPage.getFAQAnswer(0)).not.toBeVisible();
    }
  );
});
