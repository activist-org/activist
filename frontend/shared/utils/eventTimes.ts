// SPDX-License-Identifier: AGPL-3.0-or-later
// Pure converters between API event times and the details modal's form rows.

import type { EventTime, EventTimeInput } from "#shared/types/event";

export interface EventScheduleRow {
  allDay: boolean;
  start: Date;
  end: Date;
}

function toUtcDateString(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function eventTimesToFormRows(times: EventTime[]): EventScheduleRow[] {
  return times.map((time) => ({
    allDay: time.allDay,
    start: new Date(time.startTime),
    end: new Date(time.endTime),
  }));
}

export function formRowsToEventTimeInput(
  rows: EventScheduleRow[]
): EventTimeInput[] {
  return rows.map((row) => {
    const date = toUtcDateString(row.start);
    if (row.allDay) {
      return { all_day: true, date };
    }
    return {
      all_day: false,
      date,
      start_time: row.start.toISOString(),
      end_time: row.end.toISOString(),
    };
  });
}

type ScheduleRowLike = { allDay: boolean; start: Date; end?: Date };

export function rowInterval(row: ScheduleRowLike): [number, number] | null {
  if (row.allDay) {
    const dayStart = new Date(row.start);
    dayStart.setUTCHours(0, 0, 0, 0);
    const dayEnd = new Date(row.start);
    dayEnd.setUTCHours(23, 59, 59, 999);
    return [dayStart.getTime(), dayEnd.getTime()];
  }
  return row.end ? [row.start.getTime(), row.end.getTime()] : null;
}

export function hasValidTimeRanges(rows: ScheduleRowLike[]): boolean {
  return rows.every(
    (row) =>
      row.allDay || (!!row.end && row.start.getTime() < row.end.getTime())
  );
}

export function hasOverlappingTimes(rows: ScheduleRowLike[]): boolean {
  const intervals = rows
    .map(rowInterval)
    .filter((interval): interval is [number, number] => interval !== null);
  for (let i = 0; i < intervals.length; i++) {
    for (let j = i + 1; j < intervals.length; j++) {
      if (
        intervals[i]![0] < intervals[j]![1] &&
        intervals[j]![0] < intervals[i]![1]
      ) {
        return true;
      }
    }
  }
  return false;
}

export function makeScheduleRow(
  existingRows: EventScheduleRow[] = []
): EventScheduleRow {
  const latestEnd = existingRows.reduce((max, row) => {
    const interval = rowInterval(row);
    return interval && interval[1] > max ? interval[1] : max;
  }, 0);
  const start = latestEnd ? new Date(latestEnd) : new Date();
  if (
    start.getUTCMinutes() ||
    start.getUTCSeconds() ||
    start.getUTCMilliseconds()
  ) {
    start.setUTCHours(start.getUTCHours() + 1, 0, 0, 0);
  }
  return {
    allDay: false,
    start,
    end: new Date(start.getTime() + 60 * 60 * 1000),
  };
}
