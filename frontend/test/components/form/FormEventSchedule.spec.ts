// SPDX-License-Identifier: AGPL-3.0-or-later
import type { VueWrapper } from "@vue/test-utils";
import type { ZodType } from "zod";

import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getEnglishText } from "#shared/utils/i18n";

import FormEventSchedule from "../../../app/components/form/FormEventSchedule.vue";
import { FormItemStub } from "../../mocks/componentStubs";
import { createMockEvent } from "../../mocks/factories";

const stubs = {
  Form: {
    name: "Form",
    props: ["id", "schema", "submitLabel", "initialValues", "isLoading"],
    template: "<form><slot /></form>",
  },
  FormItem: FormItemStub,
  FormListItem: {
    name: "FormListItem",
    props: ["name", "label"],
    template:
      '<div :data-name="name"><slot v-bind="{ fields: { value: [] }, push: () => {}, remove: () => {}, error: \'\' }" /></div>',
  },
  FormCheckbox: true,
  FormDateTime: true,
  FormErrorMessage: true,
  IconDelete: true,
  BtnAction: true,
};

const handleSubmit = vi.fn();

const createWrapper = (): VueWrapper =>
  mount(FormEventSchedule, {
    props: { event: createMockEvent({ times: [] }), handleSubmit },
    global: { stubs },
  });

const timedRow = (startHour: string, endHour: string) => ({
  allDay: false,
  start: new Date(`2030-01-01T${startHour}:00:00Z`),
  end: new Date(`2030-01-01T${endHour}:00:00Z`),
});

const getScheduleErrors = (times: ReturnType<typeof timedRow>[]) => {
  const schema = createWrapper()
    .findComponent({ name: "Form" })
    .props("schema") as ZodType;
  return schema
    .safeParse({ times })
    .error?.issues.map((issue) => issue.message);
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("FormEventSchedule", () => {
  it("submits only the schedule", () => {
    createWrapper()
      .findComponent({ name: "Form" })
      .vm.$emit("submit", {
        times: [{ allDay: true, start: new Date("2030-01-01T00:00:00Z") }],
      });

    expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
      times: [{ all_day: true, date: "2030-01-01" }],
    });
  });

  it("accepts event times that do not overlap", () => {
    expect(
      getScheduleErrors([timedRow("10", "12"), timedRow("12", "13")])
    ).toBeUndefined();
  });

  it("rejects an event time that ends before it starts", () => {
    expect(getScheduleErrors([timedRow("12", "10")])).toContain(
      getEnglishText("i18n.components.form_event_schedule.invalid_time_range")
    );
  });

  it("rejects overlapping event times", () => {
    expect(
      getScheduleErrors([timedRow("10", "12"), timedRow("11", "13")])
    ).toEqual([
      getEnglishText("i18n.components.form_event_schedule.overlapping_times"),
    ]);
  });
});
