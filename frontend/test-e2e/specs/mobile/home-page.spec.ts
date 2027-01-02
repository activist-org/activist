// SPDX-License-Identifier: AGPL-3.0-or-later
import { newInfoMenu } from "~/test-e2e/component-objects/InfoMenu";
import { newMainNavOptions } from "~/test-e2e/component-objects/MainNavOptions";
import { newSearchbar } from "~/test-e2e/component-objects/Searchbar";
import { newSidebarRight } from "~/test-e2e/component-objects/SidebarRight";
import { newSignInMenu } from "~/test-e2e/component-objects/SignInMenu";
import { expect, test } from "~/test-e2e/global-fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/events");
});

test.describe("Home Page", { tag: ["@mobile", "@unauth"] }, () => {
  // Override to run without authentication (tests sign-in menu).
  test.use({ storageState: { cookies: [], origins: [] } });

  test("User can open searchbar", async ({ page }) => {
    const searchbar = newSearchbar(page);

    await searchbar.openToggle.click();
    await expect(searchbar.input).toHaveAttribute("placeholder", /search/i);

    await searchbar.openToggle.click();
    await expect(searchbar.input).not.toBeVisible();
  });

  test("Navigation main options: Home, Events and Organizations", async ({
    page,
  }) => {
    const { homeLink, eventsLink, organizationsLink } = newMainNavOptions(page);

    const links = [
      { link: organizationsLink, path: "/organizations" },
      { link: eventsLink, path: "/events" },
      { link: homeLink, path: "/auth/sign-in" },
    ];

    for (const { link, path } of links) {
      // Use evaluate to click directly in browser context, bypassing overlays.
      await link.evaluate((element: HTMLElement) => {
        element.click();
      });

      await page.waitForURL(`**${path}`);
      expect(page.url()).toContain(path);

      await page.goto("/events");
    }
  });

  test("Navigation submenus: Info and Join activist", async ({ page }) => {
    const sidebarRight = newSidebarRight(page);
    const infoMenu = newInfoMenu(page);
    const signInMenu = newSignInMenu(page);
    const submenus = [
      {
        submenu: infoMenu,
        options: [
          {
            link: infoMenu.helpOption,
            url: "https://docs.activist.org/activist/product/mvp/faq",
          },
          {
            link: infoMenu.documentationOption,
            url: "https://docs.activist.org/activist",
          },
          {
            link: infoMenu.legalOption,
            url: "https://docs.activist.org/activist/organization/legal",
          },
        ],
      },
      {
        submenu: signInMenu,
        options: [
          { link: signInMenu.signInOption, path: "/auth/sign-in" },
          { link: signInMenu.signUpOption, path: "/auth/sign-up" },
        ],
      },
    ];

    for (const { submenu, options } of submenus) {
      for (const option of options) {
        const { link } = option;
        await sidebarRight.openButton.click();
        await submenu.toggleOpenButton.click();

        if ("url" in option) {
          await expect(link).toHaveAttribute("href", option.url);
          await expect(link).toHaveAttribute("target", "_blank");
          await page.goto("/events");
          continue;
        }

        await link.click();
        await page.waitForURL(`**${option.path}`);
        expect(page.url()).toContain(option.path);

        await page.goto("/events");
      }
    }
  });

  test("Signed-out users are redirected to sign in from Home", async ({
    page,
  }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
  });
});
