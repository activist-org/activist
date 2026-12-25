// SPDX-License-Identifier: AGPL-3.0-or-later
import type { VueWrapper } from "@vue/test-utils";
import type { ZodType } from "zod";

import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getEnglishText } from "#shared/utils/i18n";

import ModalDetailsEvent from "../../../app/components/modal/details/ModalDetailsEvent.vue";
import {
  FormItemStub,
  FormSelectorRadioStub,
} from "../../mocks/componentStubs";
import {
  createMockEvent,
  createMockOrganization,
  createMockPhysicalLocation,
} from "../../mocks/factories";

const { eventData, locationData, updateSpy } = vi.hoisted(() => ({
  eventData: { value: null as ReturnType<typeof createMockEvent> | null },
  locationData: { value: null as Record<string, unknown>[] | null },
  updateSpy: vi.fn(),
}));

mockNuxtImport("useGetEvent", async () => {
  const { ref } = await import("vue");
  return () => ({ data: ref(eventData.value) });
});
mockNuxtImport("useEventMutations", async () => {
  const { ref } = await import("vue");
  return () => ({ update: updateSpy, updateLoading: ref(false) });
});
mockNuxtImport("useModalHandlers", () => () => ({
  handleCloseModal: vi.fn(),
}));
mockNuxtImport("useGetLocation", async () => {
  const { ref } = await import("vue");
  return () => ({ data: ref(locationData.value), pending: ref(false) });
});

const stubs = {
  ModalBase: { template: "<div><slot /></div>" },
  FormSearchLocation: {
    name: "FormSearchLocation",
    props: ["handleSubmit", "initialValues"],
    template: '<div data-testid="search-location" />',
  },
  Form: {
    name: "Form",
    props: ["id", "schema", "submitLabel", "initialValues", "isLoading"],
    template:
      '<form data-testid="form"><slot v-bind="{ values: {} }" /></form>',
  },
  FormItem: FormItemStub,
  FormListItem: {
    name: "FormListItem",
    props: ["name", "label"],
    template:
      '<div :data-name="name"><slot v-bind="{ fields: { value: [] }, push: () => {}, remove: () => {}, error: \'\' }" /></div>',
  },
  FormSelectorRadio: FormSelectorRadioStub,
  FormRadioGroup: true,
  FormCheckbox: true,
  FormTextInput: true,
  FormDateTime: true,
  FormErrorMessage: true,
  IconDelete: true,
  BtnAction: true,
};

const createWrapper = (): VueWrapper =>
  mount(ModalDetailsEvent, {
    props: { entityId: "event-1" },
    global: { stubs },
  });

beforeEach(() => {
  vi.clearAllMocks();
  locationData.value = null;
  eventData.value = createMockEvent({
    id: "event-1",
    locationType: "physical",
    onlineLocationLink: "",
    orgs: [createMockOrganization({ name: "Greenpeace" })],
    physicalLocation: createMockPhysicalLocation({
      addressOrName: "Town Hall",
      countryCode: "it",
    }),
    times: [],
  });
});

describe("ModalDetailsEvent", () => {
  it("renders the event's organization names as read-only text", () => {
    const wrapper = createWrapper();

    expect(wrapper.text()).toContain("Greenpeace");
  });

  it("shows the location search form when the event is physical", () => {
    const wrapper = createWrapper();

    expect(wrapper.find('[data-testid="search-location"]').exists()).toBe(true);
    expect(wrapper.find('[data-name="onlineLocationLink"]').exists()).toBe(
      false
    );
  });

  it("shows the online link field when the event is online", () => {
    eventData.value = createMockEvent({
      id: "event-1",
      locationType: "online",
      onlineLocationLink: "https://example.com/live",
      orgs: [createMockOrganization({ name: "Greenpeace" })],
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();

    expect(wrapper.find('[data-name="onlineLocationLink"]').exists()).toBe(
      true
    );
    expect(wrapper.find('[data-testid="search-location"]').exists()).toBe(
      false
    );
  });

  it("submits an online payload with the link and no location", () => {
    eventData.value = createMockEvent({
      id: "event-1",
      locationType: "online",
      onlineLocationLink: "https://example.com/live",
      orgs: [createMockOrganization({ name: "Greenpeace" })],
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();
    const vm = wrapper.vm as unknown as {
      handleSubmit: (values: Record<string, unknown>) => void;
    };

    vm.handleSubmit({
      onlineLocationLink: "https://example.com/stream",
      times: [
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
      ],
    });

    expect(updateSpy).toHaveBeenCalledTimes(1);
    const payload = updateSpy.mock.calls[0][0];
    expect(payload.eventId).toBe("event-1");
    expect(payload.data.location_type).toBe("online");
    expect(payload.data.online_location_link).toBe(
      "https://example.com/stream"
    );
    expect(payload.data).not.toHaveProperty("location");
    expect(payload.data.times).toHaveLength(1);
  });

  it("omits location when a physical event keeps its saved address", () => {
    const wrapper = createWrapper();
    const vm = wrapper.vm as unknown as {
      handleSubmit: (values: Record<string, unknown>) => void;
    };

    vm.handleSubmit({
      location: "__saved__",
      times: [
        {
          allDay: true,
          start: new Date("2030-01-01T00:00:00Z"),
          end: new Date("2030-01-01T23:59:59Z"),
        },
      ],
    });

    expect(updateSpy).toHaveBeenCalledTimes(1);
    const payload = updateSpy.mock.calls[0][0];
    expect(payload.data.location_type).toBe("physical");
    expect(payload.data).not.toHaveProperty("location");
    expect(payload.data.times[0]).toEqual({
      all_day: true,
      date: "2030-01-01",
    });
  });

  it("tells the user to pick a location when a physical event has none", () => {
    eventData.value = createMockEvent({
      id: "event-1",
      locationType: "physical",
      orgs: [],
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();
    const schema = wrapper
      .findComponent({ name: "Form" })
      .props("schema") as ZodType;
    const result = schema.safeParse({
      times: [
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
      ],
    });

    expect(result.error?.issues).toEqual([
      expect.objectContaining({
        path: ["location"],
        message: getEnglishText(
          "i18n.components.modal_details_event.location_required"
        ),
      }),
    ]);
  });

  it("shows the location error only once", () => {
    const wrapper = createWrapper();

    expect(
      wrapper.find('[data-name="location"] form-error-message-stub').exists()
    ).toBe(false);
  });

  it("submits a physical payload using the selected location suggestion's label", () => {
    locationData.value = [
      {
        place_id: 42,
        display_name: "Kremlin, Moscow, Russia",
        lat: "55.75",
        lon: "37.61",
        boundingbox: ["55.74", "55.76", "37.60", "37.62"],
      },
    ];
    eventData.value = createMockEvent({
      id: "event-1",
      locationType: "physical",
      onlineLocationLink: "",
      orgs: [createMockOrganization({ name: "Greenpeace" })],
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();
    const vm = wrapper.vm as unknown as {
      handleSubmitLocation: (values: Record<string, unknown>) => void;
      handleSubmit: (values: Record<string, unknown>) => void;
    };

    vm.handleSubmitLocation({
      street: "kremlin",
      country: "ru",
      city: "Moscow",
    });
    vm.handleSubmit({
      location: {
        id: 42,
        lat: 55.75,
        lon: 37.61,
        bbox: ["55.74", "55.76", "37.60", "37.62"],
      },
      times: [
        {
          allDay: false,
          start: new Date("2030-01-01T10:00:00Z"),
          end: new Date("2030-01-01T12:00:00Z"),
        },
      ],
    });

    expect(updateSpy).toHaveBeenCalledTimes(1);
    const payload = updateSpy.mock.calls[0][0];
    expect(payload.data.location_type).toBe("physical");
    expect(payload.data.location).toEqual({
      address_or_name: "Kremlin, Moscow, Russia",
      city: "Moscow",
      country_code: "ru",
      lat: "55.75",
      lon: "37.61",
      bbox: ["55.74", "55.76", "37.60", "37.62"],
    });
  });
});
