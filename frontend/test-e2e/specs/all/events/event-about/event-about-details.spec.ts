// SPDX-License-Identifier: AGPL-3.0-or-later
import { getEnglishText } from "#shared/utils/i18n";
import { navigateToLastEventSubpage } from "~/test-e2e/actions/navigation";
import { MEMBER_AUTH_STATE_PATH } from "~/test-e2e/constants/authPaths";
import { expect, test } from "~/test-e2e/global-fixtures";
import { newEventPage } from "~/test-e2e/page-objects/event/EventPage";

test.describe(
  "Event About Page - Details Editing",
  { tag: ["@desktop", "@member"] },
  () => {
    test.use({ storageState: MEMBER_AUTH_STATE_PATH });
    test.setTimeout(60000);

    test("Details card edit icon opens the details modal, not the text modal", async ({
      page,
    }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, detailsModal } = newEventPage(page);

      await expect(aboutPage.detailsCard).toBeVisible({ timeout: 15000 });
      await expect(aboutPage.detailsCardEditIcon).toBeVisible({
        timeout: 15000,
      });

      await aboutPage.detailsCardEditIcon.click();

      await expect(detailsModal.root).toBeVisible();
      await expect(detailsModal.heading).toBeVisible();
      await expect(
        page.getByText(
          getEnglishText("i18n.components.modal_text_event.edit_event_texts")
        )
      ).toHaveCount(0);

      await detailsModal.closeButton.click();
      await expect(detailsModal.root).not.toBeVisible();
    });

    test("Member can update the event's online link from the Details card", async ({
      page,
    }) => {
      const { eventId } = await navigateToLastEventSubpage(page, "about");

      const { aboutPage, detailsModal } = newEventPage(page);

      await expect(aboutPage.detailsCardEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.detailsCardEditIcon.click();
      await expect(detailsModal.root).toBeVisible();

      await detailsModal.onlineLocationTypeOption.click();

      const updatedLink = `https://example.com/live/${Date.now()}`;
      await detailsModal.onlineLinkField.fill(updatedLink);

      const updateResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "PUT" &&
          new RegExp(`/events/events/${eventId}`).test(
            new URL(res.url()).pathname
          ),
        { timeout: 20000 }
      );
      await detailsModal.submitButton.click();
      await updateResponse;

      await expect(detailsModal.root).not.toBeVisible();
      await expect(aboutPage.detailsCard).toContainText(updatedLink, {
        timeout: 15000,
      });
    });

    test("Adding a day keeps the modal open and saves a non-overlapping schedule", async ({
      page,
    }) => {
      const { eventId } = await navigateToLastEventSubpage(page, "about");

      const { aboutPage, detailsModal } = newEventPage(page);

      await expect(aboutPage.detailsCardEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.detailsCardEditIcon.click();
      await expect(detailsModal.root).toBeVisible();

      const initialCount = await detailsModal.scheduleRows.count();

      await detailsModal.addDayButton.click();
      await expect(detailsModal.root).toBeVisible();
      await expect(detailsModal.scheduleRows).toHaveCount(initialCount + 1);

      await detailsModal.addDayButton.click();
      await expect(detailsModal.root).toBeVisible();
      await expect(detailsModal.scheduleRows).toHaveCount(initialCount + 2);
      await expect(detailsModal.overlapError).toHaveCount(0);

      const updateResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "PUT" &&
          new RegExp(`/events/events/${eventId}`).test(
            new URL(res.url()).pathname
          ),
        { timeout: 20000 }
      );
      await detailsModal.submitButton.click();
      await updateResponse;

      await expect(detailsModal.root).not.toBeVisible();
    });

    test("Overlapping schedule times are rejected on submit", async ({
      page,
    }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, detailsModal } = newEventPage(page);

      await expect(aboutPage.detailsCardEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.detailsCardEditIcon.click();
      await expect(detailsModal.root).toBeVisible();

      const initialCount = await detailsModal.scheduleRows.count();

      await detailsModal.addDayButton.click();
      await detailsModal.addDayButton.click();
      await expect(detailsModal.scheduleRows).toHaveCount(initialCount + 2);

      const sharedDate = "12/25/2035";
      for (const idx of [initialCount, initialCount + 1]) {
        await detailsModal.allDayCheckbox(idx).check();
        await detailsModal.scheduleStartField(idx).click();
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type(sharedDate);
        await page.keyboard.press("Enter");
      }

      await detailsModal.submitButton.click();

      await expect(detailsModal.overlapError).toBeVisible();
      await expect(detailsModal.root).toBeVisible();
    });
  }
);
