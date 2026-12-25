// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";

import { formatSearchAddress } from "../../shared/utils/formatSearchAddress";

describe("formatSearchAddress", () => {
  it.each([
    ["10, Downing Street, London", "10 Downing Street, London"],
    ["12a, Hauptstraße, Berlin", "12a Hauptstraße, Berlin"],
    ["Kremlin, Moscow, Russia", "Kremlin, Moscow, Russia"],
    [
      "10 Downing Street, 10, Downing Street",
      "10 Downing Street, 10, Downing Street",
    ],
  ])("formats %s as %s", (displayName, address) => {
    expect(formatSearchAddress(displayName)).toBe(address);
  });

  it("drops trailing parts that do not fit in 255 characters", () => {
    const fits = `Town Hall, ${"A".repeat(200)}`;

    expect(formatSearchAddress(`${fits}, ${"B".repeat(100)}`)).toBe(fits);
  });

  it("cuts a single part that does not fit in 255 characters", () => {
    expect(formatSearchAddress("A".repeat(300))).toHaveLength(255);
  });
});
