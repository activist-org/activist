// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ModalScheduleEvent from "../../../app/components/modal/schedule/ModalScheduleEvent.vue";
import { createMockEvent } from "../../mocks/factories";

const { eventData, updateSpy, closeSpy } = vi.hoisted(() => ({
  eventData: { value: undefined as CommunityEvent | undefined },
  updateSpy: vi.fn(),
  closeSpy: vi.fn(),
}));

mockNuxtImport("useGetEvent", async () => {
  const { ref } = await import("vue");
  return () => ({ data: ref(eventData.value) });
});
mockNuxtImport("useEventMutations", async () => {
  const { ref } = await import("vue");
  return (options: OptionMutation) => ({
    update: (vars: unknown) => {
      updateSpy(vars);
      options.update?.onSuccess?.();
    },
    loadingUpdateEvent: ref(false),
  });
});
mockNuxtImport("useModalHandlers", () => () => ({
  handleCloseModal: closeSpy,
}));

const createForm = () =>
  mount(ModalScheduleEvent, {
    props: { entityId: "event-1" },
    global: {
      stubs: {
        ModalBase: { template: "<div><slot /></div>" },
        FormEventSchedule: {
          name: "FormEventSchedule",
          props: ["event", "handleSubmit", "isLoading"],
          template: "<form />",
        },
      },
    },
  }).findComponent({ name: "FormEventSchedule" });

beforeEach(() => {
  vi.clearAllMocks();
  eventData.value = createMockEvent({ id: "event-1" });
});

describe("ModalScheduleEvent", () => {
  it("waits for the event before showing the form", () => {
    eventData.value = undefined;

    expect(createForm().exists()).toBe(false);
  });

  it("saves the event and closes", () => {
    const values = { times: [{ all_day: true, date: "2030-01-01" }] };

    createForm().props("handleSubmit")(values);

    expect(updateSpy).toHaveBeenCalledExactlyOnceWith({
      eventId: "event-1",
      data: values,
    });
    expect(closeSpy).toHaveBeenCalledOnce();
  });
});
