// SPDX-License-Identifier: AGPL-3.0-or-later
import { fireEvent, screen, waitFor } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FormEventSchedule from "../../../app/components/form/FormEventSchedule.vue";
import { getEnglishText } from "../../../shared/utils/i18n";
import { createMockEvent } from "../../mocks/factories";
import render from "../../render";

const submitLabel = "i18n.components.modal_schedule_event.update_schedule";
const title = "i18n.components.modal_schedule_event.edit_event_schedule";

const stubs = {
  FormDateTime: { template: "<div />" },
  IconDelete: { template: "<button />" },
};

const handleSubmit = vi.fn();

const timedRow = (startHour: string, endHour: string) => ({
  allDay: false,
  startTime: `2030-01-01T${startHour}:00:00Z`,
  endTime: `2030-01-01T${endHour}:00:00Z`,
});

const renderForm = (times: Partial<EventTime>[]) =>
  render(FormEventSchedule, {
    props: {
      event: createMockEvent({ times: times as EventTime[] }),
      handleSubmit,
      submitLabel,
      title,
    },
    global: { stubs },
  });

const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: getEnglishText(submitLabel) })
  );

beforeEach(() => {
  vi.clearAllMocks();
});

describe("FormEventSchedule", () => {
  it("renders the title and a group for each day", async () => {
    await renderForm([timedRow("10", "12"), timedRow("12", "13")]);

    expect(
      screen.getByRole("heading", { level: 2, name: getEnglishText(title) })
    ).toBeTruthy();
    expect(screen.getByRole("group", { name: "Day 1" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Day 2" })).toBeTruthy();
  });

  it("adds a day", async () => {
    await renderForm([timedRow("10", "12")]);

    await fireEvent.click(
      screen.getByRole("button", {
        name: getEnglishText(
          "i18n.components.form_event_schedule.add_day_aria_label"
        ),
      })
    );

    expect(await screen.findByRole("group", { name: "Day 2" })).toBeTruthy();
  });

  it("submits an all-day row as just its date", async () => {
    await renderForm([
      {
        allDay: true,
        startTime: "2030-01-01T00:00:00Z",
        endTime: "2030-01-01T23:59:59Z",
      },
    ]);

    await submit();

    await waitFor(() =>
      expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
        times: [{ all_day: true, date: "2030-01-01" }],
      })
    );
  });

  it("submits event times that do not overlap", async () => {
    await renderForm([timedRow("10", "12"), timedRow("12", "13")]);

    await submit();

    await waitFor(() => expect(handleSubmit).toHaveBeenCalledOnce());
  });

  it.each([
    [
      "an event time that ends before it starts",
      [timedRow("12", "10")],
      "i18n.components.form_event_schedule.invalid_time_range",
    ],
    [
      "overlapping event times",
      [timedRow("10", "12"), timedRow("11", "13")],
      "i18n.components.form_event_schedule.overlapping_times",
    ],
  ])("rejects %s", async (_case, times, errorKey) => {
    await renderForm(times);

    await submit();

    expect(await screen.findByText(getEnglishText(errorKey))).toBeTruthy();
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
