// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";

import {
  formatRouteDuration,
  getRouteDuration,
} from "../../../app/composables/map/routeDuration";

describe("route duration helpers", () => {
  it("returns the duration for the selected route", () => {
    expect(getRouteDuration([{ duration: 300 }, { duration: 900 }], 1)).toBe(
      900
    );
  });

  it("returns no estimate when the route or duration is missing or invalid", () => {
    expect(getRouteDuration(undefined)).toBeUndefined();
    expect(getRouteDuration([{}])).toBeUndefined();
    expect(getRouteDuration([{ duration: Number.NaN }])).toBeUndefined();
    expect(getRouteDuration([{ duration: 300 }], 1)).toBeUndefined();
  });

  it("formats estimates as localized minute units", () => {
    expect(formatRouteDuration(120, "en-US")).toBe("2 min");
    expect(formatRouteDuration(1, "en-US")).toBe("1 min");
  });

  it("does not format a missing or invalid estimate", () => {
    expect(formatRouteDuration(undefined, "en-US")).toBeUndefined();
    expect(formatRouteDuration(-1, "en-US")).toBeUndefined();
  });
});
