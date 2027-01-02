// SPDX-License-Identifier: AGPL-3.0-or-later
import { pressControlKey } from "~/test-e2e/actions/keyboard";
import { newInfoMenu } from "~/test-e2e/component-objects/InfoMenu";
import { newMainNavOptions } from "~/test-e2e/component-objects/MainNavOptions";
import { newSearchbar } from "~/test-e2e/component-objects/Searchbar";
import { newSidebarLeft } from "~/test-e2e/component-objects/SidebarLeft";
import { newSignInMenu } from "~/test-e2e/component-objects/SignInMenu";
import { expect, test } from "~/test-e2e/global-fixtures";

test.beforeEach(async ({ page }) => {
  await page.goto("/events");

  // SidebarLeft automatically expands because the mouse starts in the top left.
  const sidebar = newSidebarLeft(page);
  await expect(sidebar.root).toBeVisible();
});

test.describe("Home Page", { tag: ["@desktop", "@unauth"] }, () => {
  // Override to run without authentication (tests sign-in menu).
  test.use({ storageState: { cookies: [], origins: [] } });

  test("User can open searchbar", async ({ page }) => {
    const sidebarLeft = newSidebarLeft(page);
    const searchbar = newSearchbar(page);

    await sidebarLeft.mouseEnter();
    await expect(searchbar.input).toHaveAttribute("placeholder", /search/i);

    await sidebarLeft.close();
    await expect(searchbar.input).not.toBeVisible();
  });

  test("User can open searchbar with CTRL+'/'", async ({ page }) => {
    const sidebarLeft = newSidebarLeft(page);
    const searchbar = newSearchbar(page);

    await sidebarLeft.close();
    await sidebarLeft.expectIsCollapsed();

    await pressControlKey(page, "/");
    await sidebarLeft.expectIsExpanded("CTRL+'/' should expand left sidebar");
    await sidebarLeft.expectIsLockedOpen(
      "CTRL+'/' should lock left sidebar open"
    );
    await expect(searchbar.input).toBeFocused();

    await sidebarLeft.lockToggle.click();
    await sidebarLeft.mouseLeave();

    // Verify searchbar is no longer visible/focused when sidebar is closed.
    await expect(searchbar.input).not.toBeVisible();
  });

  test("Navigation main options: Events and Organizations", async ({
    page,
  }) => {
    const { eventsLink, organizationsLink } = newMainNavOptions(page);

    const links = [
      { link: organizationsLink, path: "/organizations" },
      { link: eventsLink, path: "/events" },
    ];

    for (const { link, path } of links) {
      await link.click();

      await page.waitForURL(`**${path}`);
      expect(page.url()).toContain(path);
    }
  });

  test("Navigation submenus: Info and Join activist", async ({ page }) => {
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

  test("Left Menu should expand, collapse, and lock open", async ({ page }) => {
    const sidebarLeft = newSidebarLeft(page);

    await sidebarLeft.close();

    await sidebarLeft.expectIsCollapsed("should be collapsed");

    await sidebarLeft.mouseEnter();
    await sidebarLeft.expectIsExpanded("should expand on mouse enter");
    await sidebarLeft.expectIsUnlocked("should be unlocked");

    await sidebarLeft.mouseLeave();
    await sidebarLeft.expectIsCollapsed("should collapse on mouse leave");

    await sidebarLeft.mouseEnter();
    await sidebarLeft.expectIsExpanded("should expand on mouse enter");

    await sidebarLeft.lockToggle.click();
    await sidebarLeft.mouseLeave();
    await sidebarLeft.expectIsLockedOpen(
      "lock toggle button should point left when locked"
    );
    await sidebarLeft.expectIsExpanded(
      "should stay expanded on mouse leave when locked"
    );

    await sidebarLeft.mouseEnter();
    await sidebarLeft.lockToggle.click();
    await sidebarLeft.expectIsUnlocked(
      "lock toggle button should point right when unlocked"
    );

    await sidebarLeft.mouseLeave();
    await sidebarLeft.expectIsCollapsed(
      "should collapse on mouse leave when unlocked"
    );
  });

  test("Signed-out users are redirected to sign in from Home", async ({
    page,
  }) => {
    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth\/sign-in/);
  });
});
