// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from "vitest";

import {
  eventTimesToFormRows,
  formRowsToEventTimeInput,
  hasOverlappingTimes,
  hasValidTimeRanges,
  makeScheduleRow,
} from "../../shared/utils/eventTimes";

describe("utils/eventTimes", () => {
  it("eventTimesToFormRows maps API times to form rows", () => {
    const rows = eventTimesToFormRows([
      {
        startTime: "2030-01-01T10:00:00Z",
        endTime: "2030-01-01T12:00:00Z",
        allDay: false,
        date: "2030-01-01",
      },
    ]);

    expect(rows).toHaveLength(1);
    expect(rows[0].allDay).toBe(false);
    expect(rows[0].start.toISOString()).toBe("2030-01-01T10:00:00.000Z");
    expect(rows[0].end.toISOString()).toBe("2030-01-01T12:00:00.000Z");
  });

  it("formRowsToEventTimeInput round-trips a timed row", () => {
    const input = formRowsToEventTimeInput([
      {
        allDay: false,
        start: new Date("2030-01-01T10:00:00Z"),
        end: new Date("2030-01-01T12:00:00Z"),
      },
    ]);

    expect(input[0]).toEqual({
      all_day: false,
      date: "2030-01-01",
      start_time: "2030-01-01T10:00:00.000Z",
      end_time: "2030-01-01T12:00:00.000Z",
    });
  });

  it("formRowsToEventTimeInput emits an all-day entry with just a date", () => {
    const input = formRowsToEventTimeInput([
      {
        allDay: true,
        start: new Date("2030-01-01T00:00:00Z"),
        end: new Date("2030-01-01T23:59:59Z"),
      },
    ]);

    expect(input[0]).toEqual({ all_day: true, date: "2030-01-01" });
  });

  it("hasOverlappingTimes spans the whole UTC day for an all-day row", () => {
    const allDay = { allDay: true, start: new Date("2030-01-01T09:00:00Z") };
    const timedRow = (start: string, end: string) => ({
      allDay: false,
      start: new Date(start),
      end: new Date(end),
    });

    expect(
      hasOverlappingTimes([
        allDay,
        timedRow("2030-01-01T00:00:00Z", "2030-01-01T01:00:00Z"),
      ])
    ).toBe(true);
    expect(
      hasOverlappingTimes([
        allDay,
        timedRow("2030-01-02T00:00:00Z", "2030-01-02T01:00:00Z"),
      ])
    ).toBe(false);
  });

  it("hasOverlappingTimes ignores a timed row missing its end", () => {
    expect(
      hasOverlappingTimes([
        { allDay: true, start: new Date("2030-01-01T00:00:00Z") },
        { allDay: false, start: new Date("2030-01-01T09:00:00Z") },
      ])
    ).toBe(false);
  });

  it("hasValidTimeRanges allows an all-day row without an end", () => {
    expect(
      hasValidTimeRanges([
        { allDay: true, start: new Date("2030-01-01T00:00:00Z") },
      ])
    ).toBe(true);
  });

  it("hasValidTimeRanges rejects a timed row whose end is not after its start", () => {
    expect(
      hasValidTimeRanges([
        {
          allDay: false,
          start: new Date("2030-01-01T12:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
      ])
    ).toBe(false);
  });

  it("hasOverlappingTimes detects overlapping timed rows", () => {
    expect(
      hasOverlappingTimes([
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
        {
          allDay: false,
          start: new Date("2030-01-01T11:00:00Z"),
          end: new Date("2030-01-01T13:00:00Z"),
        },
      ])
    ).toBe(true);
  });

  it("hasOverlappingTimes allows adjacent non-overlapping rows", () => {
    expect(
      hasOverlappingTimes([
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T11:00:00Z"),
        },
        {
          allDay: false,
          start: new Date("2030-01-01T11:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
      ])
    ).toBe(false);
  });

  it("hasOverlappingTimes treats an all-day row as its whole day", () => {
    expect(
      hasOverlappingTimes([
        { allDay: true, start: new Date("2030-01-01T00:00:00Z") },
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T11:00:00Z"),
        },
      ])
    ).toBe(true);
  });

  it("makeScheduleRow defaults to a one-hour timed row on the hour when empty", () => {
    const row = makeScheduleRow();

    expect(row.allDay).toBe(false);
    expect(row.start.getUTCMinutes()).toBe(0);
    expect(row.start.getUTCSeconds()).toBe(0);
    expect(row.start.getUTCMilliseconds()).toBe(0);
    expect(row.end.getTime() - row.start.getTime()).toBe(60 * 60 * 1000);
  });

  it("makeScheduleRow starts on the next full hour after the latest existing end", () => {
    const row = makeScheduleRow([
      {
        allDay: false,
        start: new Date("2030-01-01T13:59:00Z"),
        end: new Date("2030-01-01T21:59:00Z"),
      },
    ]);

    expect(row.start.toISOString()).toBe("2030-01-01T22:00:00.000Z");
    expect(row.end.toISOString()).toBe("2030-01-01T23:00:00.000Z");
    expect(
      hasOverlappingTimes([
        {
          allDay: false,
          start: new Date("2030-01-01T13:59:00Z"),
          end: new Date("2030-01-01T21:59:00Z"),
        },
        row,
      ])
    ).toBe(false);
  });

  it("makeScheduleRow starts the next day after an all-day row", () => {
    const row = makeScheduleRow([
      {
        allDay: true,
        start: new Date("2030-01-01T09:00:00Z"),
        end: new Date(),
      },
    ]);

    expect(row.start.toISOString()).toBe("2030-01-02T00:00:00.000Z");
  });
});
