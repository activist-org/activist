// SPDX-License-Identifier: AGPL-3.0-or-later
/** Landing page, authentication, and the signed-in shell. */

import { c } from "./case.mjs";

export const LANDING_AUTH_SCENARIOS = [
  // MARK: Landing

  c("L-DISP-01", "Page title and hero visible"),
  c("L-NAV-01", "Navigate to Events"),
  c("L-NAV-02", "Navigate to Organizations"),
  c("L-NAV-03", "Sign In / Sign Up CTAs"),
  c("L-NAV-04", "Learn More sections"),
  c("L-INT-01", "Footer links"),
  c("L-INT-02", "Social link counts"),
  c("L-INT-03", "Theme toggle"),
  c("L-INT-04", "Language selector"),
  c("L-A11Y-01", "Landing axe scan"),

  // MARK: Sign in

  c("A-VAL-01", "Empty/invalid credentials"),
  c("A-HAPPY-01", "Sign in to home + cookie"),
  c("A-ERR-01", "401 / 429 / network failure"),
  c("A-UI-01", "Show/hide password"),
  c("A-A11Y-01", "Sign-in axe"),

  // MARK: Sign up

  c("A-VAL-02", "Password strength / mismatch / captcha"),
  c("A-HAPPY-02", "Sign up, confirm email, sign in"),

  // MARK: Password reset

  c("A-VAL-05", "Invalid email on reset request"),
  c("A-HAPPY-03", "Password reset end-to-end"),
  c("A-DISP-04", "/auth/reset-password form"),
  c("A-DISP-03", "/auth/set-password form"),

  // MARK: Email confirm

  c("A-DISP-02", "/auth/confirm/email standalone UX"),

  // MARK: Sign out

  c("A-HAPPY-04", "Sign out"),
  // No page uses the userOnly middleware yet, and it drops the requested URL,
  // so neither redirect exists to test.
  c("A-AUTH-01", "Protected page sends a signed-out user to sign in", {
    required: false,
  }),
  c("A-NAV-01", "Sign in returns to the page that was requested", {
    required: false,
  }),

  // MARK: Home & shell

  c("H-DISP-01", "Home loads for authed user"),
  c("H-INT-01", "Topics filter expand/collapse"),
  c("H-INT-02", "Search modal shortcut"),
  c("H-NAV-01", "Nav to Events / Organizations"),
  c("H-A11Y-01", "Home axe"),
  // Search results are owned by S-INT-01 and home topic URL persistence by
  // T-INT-03, so duplicate rows here were double counting the same work.
];
