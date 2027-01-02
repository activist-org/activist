// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";

import { createContactMailto } from "../../app/utils/contactEmail";

describe("createContactMailto", () => {
  it("creates an addressed, encoded email with the sender details and message", () => {
    const mailto = createContactMailto({
      name: "Alex Example",
      email: "alex+activist@example.org",
      subject: "Partnership & support?",
      message: "Hello team,\nI'd like to help.",
    });
    const url = new URL(mailto);

    expect(url.protocol).toBe("mailto:");
    expect(url.pathname).toBe("team@activist.org");
    expect(url.searchParams.get("subject")).toBe(
      "activist contact form: Partnership & support?"
    );
    expect(url.searchParams.get("body")).toBe(
      "Name: Alex Example\nEmail: alex+activist@example.org\n\nHello team,\nI'd like to help."
    );
  });
});
