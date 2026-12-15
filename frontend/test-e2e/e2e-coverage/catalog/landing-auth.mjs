// SPDX-License-Identifier: AGPL-3.0-or-later
/** Landing page, authentication, and the signed-in shell. */

import { c } from "./case.mjs";

export const LANDING_AUTH_SCENARIOS = [
  // MARK: Landing

  c("L-DISP-01", "The landing page shows the activist title"),
  c("L-NAV-01", "A visitor can go from the landing page to Events"),
  c("L-NAV-02", "A visitor can go from the landing page to Organizations"),
  c("L-NAV-03", "A visitor can go from the landing page to sign in or sign up"),
  c("L-NAV-04", "Each Learn More link opens its page"),
  c("L-INT-01", "Footer links point to the right pages"),
  c("L-INT-02", "Community links appear the expected number of times"),
  c("L-INT-03", "A visitor can switch the theme"),
  c("L-INT-04", "A visitor can switch the language"),
  c("L-A11Y-01", "The landing page passes an accessibility scan"),

  // MARK: Sign in

  c("A-VAL-01", "Sign-in shows an error for invalid credentials"),
  c(
    "A-HAPPY-01",
    "A user can sign in, gets a session cookie and lands on home"
  ),
  c("A-ERR-01", "Sign-in shows clear errors for 401, 429 and network failures"),
  c("A-UI-01", "A user can show and hide the password while signing in"),
  c("A-A11Y-01", "The sign-in page passes an accessibility scan"),

  // MARK: Sign up

  c(
    "A-VAL-02",
    "Sign-up shows password strength, mismatch errors and the captcha"
  ),
  c("A-HAPPY-02", "A new user can sign up, confirm their email and sign in"),

  // MARK: Password reset

  c("A-VAL-05", "Password reset rejects an invalid email address"),
  c(
    "A-HAPPY-03",
    "A user can reset their password by email and sign in with it"
  ),
  c("A-DISP-04", "The reset-password page opens and links back to sign-in"),
  c("A-DISP-03", "The set-password page shows its form"),

  // MARK: Email confirm

  c("A-DISP-02", "The confirm-email page explains what to do next"),

  // MARK: Sign out

  c("A-HAPPY-04", "A signed-in user can sign out"),
  c(
    "A-AUTH-01",
    "A signed-out user who opens a protected page is sent to sign in",
    {
      required: false,
      reason: "No page uses the userOnly middleware yet.",
    }
  ),
  c("A-NAV-01", "After signing in, a user returns to the page they asked for", {
    required: false,
    reason: "The userOnly middleware drops the requested URL.",
  }),

  // MARK: Home & shell

  c("H-DISP-01", "Home loads for a signed-in user"),
  c("H-INT-01", "A user can expand and collapse the topics filter on home"),
  c("H-INT-02", "A user can open search from home with the keyboard shortcuts"),
  c("H-NAV-01", "The main navigation links to Events and Organizations"),
  c("H-A11Y-01", "Home passes an accessibility scan"),
  // Search results are owned by S-INT-01 and home topic URL persistence by
  // T-INT-03, so duplicate rows here were double counting the same work.
];
