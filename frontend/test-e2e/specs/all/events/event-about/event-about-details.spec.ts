// SPDX-License-Identifier: AGPL-3.0-or-later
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
    // These tests edit the same event, so they must not run in parallel.
    test.describe.configure({ mode: "default" });

    test("Details card edit icons open their own modals", async ({ page }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, locationModal, scheduleModal } = newEventPage(page);

      await expect(aboutPage.locationEditIcon).toBeVisible({ timeout: 15000 });
      await aboutPage.locationEditIcon.click();
      await expect(locationModal.heading).toBeVisible();
      await expect(scheduleModal.root).toHaveCount(0);

      await locationModal.closeButton.click();
      await expect(locationModal.root).toBeHidden();

      await aboutPage.scheduleEditIcon.click();
      await expect(scheduleModal.heading).toBeVisible();
      await expect(locationModal.root).toHaveCount(0);

      await scheduleModal.closeButton.click();
      await expect(scheduleModal.root).toBeHidden();
    });

    test("Member can update the event's online link from the Details card", async ({
      page,
    }) => {
      const { eventId } = await navigateToLastEventSubpage(page, "about");

      const { aboutPage, locationModal } = newEventPage(page);

      await expect(aboutPage.locationEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.locationEditIcon.click();
      await expect(locationModal.root).toBeVisible();

      await locationModal.onlineLocationTypeOption.click();

      const updatedLink = `https://example.com/live/${Date.now()}`;
      await locationModal.onlineLinkField.fill(updatedLink);

      const updateResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "PUT" &&
          new RegExp(`/events/events/${eventId}`).test(
            new URL(res.url()).pathname
          ),
        { timeout: 20000 }
      );
      await locationModal.submitButton.click();
      await updateResponse;

      await expect(locationModal.root).not.toBeVisible();
      await expect(aboutPage.detailsCard).toContainText(updatedLink, {
        timeout: 15000,
      });
    });

    test("Member can change the event's address by picking a search result", async ({
      page,
    }) => {
      const address = "10, Downing Street, London, United Kingdom";
      await page.route(/nominatim\.openstreetmap\.org/, (route) =>
        route.fulfill({
          json: [
            {
              place_id: 123456,
              display_name: address,
              lat: "51.5034",
              lon: "-0.1276",
              boundingbox: ["51.50", "51.51", "-0.13", "-0.12"],
            },
          ],
        })
      );
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, locationModal } = newEventPage(page);

      await aboutPage.locationEditIcon.click();
      await locationModal.physicalLocationTypeOption.click();
      await locationModal.cityField.fill("london");
      await locationModal.streetField.fill("10 downing st");
      // Selecting a country moves focus back to its input a frame later, so do it last.
      await locationModal.countryField.fill("United Kingdom");
      await locationModal.countryOption("United Kingdom").click();
      await locationModal.searchButton.click();
      await locationModal.searchResult(address).check();
      await locationModal.submitButton.click();

      await expect(locationModal.root).toBeHidden();
      await expect(aboutPage.detailsCard).toContainText("10 Downing Street");
    });

    test("Adding a day keeps the modal open and saves a non-overlapping schedule", async ({
      page,
    }) => {
      const { eventId } = await navigateToLastEventSubpage(page, "about");

      const { aboutPage, scheduleModal } = newEventPage(page);

      await expect(aboutPage.scheduleEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.scheduleEditIcon.click();
      await expect(scheduleModal.root).toBeVisible();

      const initialCount = await scheduleModal.scheduleRows.count();

      await scheduleModal.addDayButton.click();
      await expect(scheduleModal.root).toBeVisible();
      await expect(scheduleModal.scheduleRows).toHaveCount(initialCount + 1);

      await scheduleModal.addDayButton.click();
      await expect(scheduleModal.root).toBeVisible();
      await expect(scheduleModal.scheduleRows).toHaveCount(initialCount + 2);
      await expect(scheduleModal.overlapError).toHaveCount(0);

      const updateResponse = page.waitForResponse(
        (res) =>
          res.request().method() === "PUT" &&
          new RegExp(`/events/events/${eventId}`).test(
            new URL(res.url()).pathname
          ),
        { timeout: 20000 }
      );
      await scheduleModal.submitButton.click();
      await updateResponse;

      await expect(scheduleModal.root).not.toBeVisible();
    });

    test("Pressing Enter on the add day button adds a day without saving", async ({
      page,
    }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, scheduleModal } = newEventPage(page);

      await aboutPage.scheduleEditIcon.click();
      await expect(scheduleModal.scheduleRows.first()).toBeVisible();
      const initialCount = await scheduleModal.scheduleRows.count();

      await scheduleModal.addDayButton.press("Enter");

      await expect(scheduleModal.scheduleRows).toHaveCount(initialCount + 1);
    });

    test("A day saved as all day is shown as all day when reopened", async ({
      page,
    }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, scheduleModal } = newEventPage(page);

      await aboutPage.scheduleEditIcon.click();
      await expect(scheduleModal.scheduleRows.first()).toBeVisible();

      const initialCount = await scheduleModal.scheduleRows.count();
      for (let count = initialCount; count > 1; count--) {
        await scheduleModal.removeRowButton(0).click();
        await expect(scheduleModal.scheduleRows).toHaveCount(count - 1);
      }
      await scheduleModal.allDayCheckbox(0).check();
      await scheduleModal.submitButton.click();
      await expect(scheduleModal.root).toBeHidden();

      await aboutPage.scheduleEditIcon.click();

      await expect(scheduleModal.scheduleRows).toHaveCount(1);
      await expect(scheduleModal.allDayCheckbox(0)).toBeChecked();
    });

    test("Overlapping schedule times are rejected on submit", async ({
      page,
    }) => {
      await navigateToLastEventSubpage(page, "about");

      const { aboutPage, scheduleModal } = newEventPage(page);

      await expect(aboutPage.scheduleEditIcon).toBeVisible({
        timeout: 15000,
      });
      await aboutPage.scheduleEditIcon.click();
      await expect(scheduleModal.root).toBeVisible();

      const initialCount = await scheduleModal.scheduleRows.count();

      await scheduleModal.addDayButton.click();
      await scheduleModal.addDayButton.click();
      await expect(scheduleModal.scheduleRows).toHaveCount(initialCount + 2);

      const sharedDate = "12/25/2035";
      for (const idx of [initialCount, initialCount + 1]) {
        await scheduleModal.allDayCheckbox(idx).check();
        await scheduleModal.scheduleStartField(idx).click();
        await page.keyboard.press("ControlOrMeta+a");
        await page.keyboard.type(sharedDate);
        await page.keyboard.press("Enter");
      }

      await scheduleModal.submitButton.click();

      await expect(scheduleModal.overlapError).toBeVisible();
      await expect(scheduleModal.root).toBeVisible();
    });
  }
);
