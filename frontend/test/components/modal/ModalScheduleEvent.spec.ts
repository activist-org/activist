// SPDX-License-Identifier: AGPL-3.0-or-later
import type { VueWrapper } from "@vue/test-utils";
import type { ZodType } from "zod";

import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getEnglishText } from "#shared/utils/i18n";

import ModalScheduleEvent from "../../../app/components/modal/schedule/ModalScheduleEvent.vue";
import { FormItemStub } from "../../mocks/componentStubs";
import { createMockEvent } from "../../mocks/factories";

const { updateSpy } = vi.hoisted(() => ({ updateSpy: vi.fn() }));

mockNuxtImport("useGetEvent", async () => {
  const { ref } = await import("vue");
  return () => ({ data: ref(createMockEvent({ id: "event-1", times: [] })) });
});
mockNuxtImport("useEventMutations", async () => {
  const { ref } = await import("vue");
  return () => ({ update: updateSpy, updateLoading: ref(false) });
});
mockNuxtImport("useModalHandlers", () => () => ({
  handleCloseModal: vi.fn(),
}));

const stubs = {
  ModalBase: { template: "<div><slot /></div>" },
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

const createWrapper = (): VueWrapper =>
  mount(ModalScheduleEvent, {
    props: { entityId: "event-1" },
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

describe("ModalScheduleEvent", () => {
  it("submits only the schedule", () => {
    const vm = createWrapper().vm as unknown as {
      handleSubmit: (values: Record<string, unknown>) => void;
    };

    vm.handleSubmit({
      times: [{ allDay: true, start: new Date("2030-01-01T00:00:00Z") }],
    });

    expect(updateSpy).toHaveBeenCalledExactlyOnceWith({
      eventId: "event-1",
      data: { times: [{ all_day: true, date: "2030-01-01" }] },
    });
  });

  it("accepts event times that do not overlap", () => {
    expect(
      getScheduleErrors([timedRow("10", "12"), timedRow("12", "13")])
    ).toBeUndefined();
  });

  it("rejects an event time that ends before it starts", () => {
    expect(getScheduleErrors([timedRow("12", "10")])).toContain(
      getEnglishText("i18n.components.modal_schedule_event.invalid_time_range")
    );
  });

  it("rejects overlapping event times", () => {
    expect(
      getScheduleErrors([timedRow("10", "12"), timedRow("11", "13")])
    ).toEqual([
      getEnglishText("i18n.components.modal_schedule_event.overlapping_times"),
    ]);
  });
});
