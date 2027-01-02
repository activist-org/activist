// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";

import { getScriptSrcDirective } from "../../shared/security/contentSecurityPolicy";

describe("script-src Content Security Policy", () => {
  it("omits unsafe allowances in production while retaining the nonce", () => {
    const directive = getScriptSrcDirective(false);

    expect(directive).not.toContain("'unsafe-inline'");
    expect(directive).not.toContain("'unsafe-eval'");
    expect(directive).toContain("'strict-dynamic'");
    expect(directive).toContain("'nonce-{{nonce}}'");
  });

  it("retains the allowances needed by development tooling", () => {
    const directive = getScriptSrcDirective(true);

    expect(directive).toContain("'unsafe-inline'");
    expect(directive).toContain("'unsafe-eval'");
  });
});
