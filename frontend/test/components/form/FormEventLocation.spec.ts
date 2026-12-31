// SPDX-License-Identifier: AGPL-3.0-or-later
import type { VueWrapper } from "@vue/test-utils";
import type { ZodType } from "zod";

import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getEnglishText } from "#shared/utils/i18n";

import FormEventLocation from "../../../app/components/form/FormEventLocation.vue";
import {
  FormItemStub,
  FormSelectorRadioStub,
} from "../../mocks/componentStubs";
import {
  createMockEvent,
  createMockPhysicalLocation,
} from "../../mocks/factories";

const { locationData } = vi.hoisted(() => ({
  locationData: { value: null as Record<string, unknown>[] | null },
}));

mockNuxtImport("useGetLocation", async () => {
  const { ref } = await import("vue");
  return () => ({ data: ref(locationData.value), pending: ref(false) });
});

const stubs = {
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
  FormSelectorRadio: FormSelectorRadioStub,
  FormRadioGroup: true,
  FormTextInput: true,
  FormErrorMessage: true,
};

const handleSubmit = vi.fn();
let event: CommunityEvent;

const createWrapper = (): VueWrapper =>
  mount(FormEventLocation, {
    props: { event, handleSubmit },
    global: { stubs },
  });

const submitForm = (wrapper: VueWrapper, values: Record<string, unknown>) =>
  wrapper.findComponent({ name: "Form" }).vm.$emit("submit", values);

const getErrors = (values: Record<string, unknown>) => {
  const schema = createWrapper()
    .findComponent({ name: "Form" })
    .props("schema") as ZodType;
  return schema.safeParse(values).error?.issues ?? [];
};

const kremlinResult = {
  place_id: 42,
  display_name: "Kremlin, Moscow, Russia",
  lat: "55.75",
  lon: "37.61",
  boundingbox: ["55.74", "55.76", "37.60", "37.62"],
};
const kremlinPick = {
  id: 42,
  lat: 55.75,
  lon: 37.61,
  bbox: ["55.74", "55.76", "37.60", "37.62"],
};

beforeEach(() => {
  vi.clearAllMocks();
  locationData.value = null;
  event = createMockEvent({
    id: "event-1",
    locationType: "physical",
    onlineLocationLink: "",
    physicalLocation: createMockPhysicalLocation({
      addressOrName: "Town Hall",
      countryCode: "it",
    }),
    times: [],
  });
});

describe("FormEventLocation", () => {
  it("shows the location search form when the event is physical", () => {
    const wrapper = createWrapper();

    expect(wrapper.find('[data-testid="search-location"]').exists()).toBe(true);
    expect(wrapper.find('[data-name="onlineLocationLink"]').exists()).toBe(
      false
    );
  });

  it("shows the online link field when the event is online", () => {
    event = createMockEvent({
      id: "event-1",
      locationType: "online",
      onlineLocationLink: "https://example.com/live",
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

  it("opens on the online link when an event with a link has no location type", () => {
    event = createMockEvent({
      id: "event-1",
      locationType: undefined,
      onlineLocationLink: "https://example.com/live",
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();

    expect(wrapper.find('[data-name="onlineLocationLink"]').exists()).toBe(
      true
    );
  });

  it("submits an online payload with only the link and type", () => {
    event = createMockEvent({
      id: "event-1",
      locationType: "online",
      onlineLocationLink: "https://example.com/live",
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();

    submitForm(wrapper, {
      onlineLocationLink: "https://example.com/stream",
    });

    expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
      location_type: "online",
      online_location_link: "https://example.com/stream",
    });
  });

  it("omits location when a physical event keeps its saved address", () => {
    const wrapper = createWrapper();

    submitForm(wrapper, {
      location: "__saved__",
    });

    expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
      location_type: "physical",
    });
  });

  it("tells the user to pick a location when a physical event has none", () => {
    event = createMockEvent({
      id: "event-1",
      locationType: "physical",
      physicalLocation: undefined,
      times: [],
    });

    expect(getErrors({})).toEqual([
      expect.objectContaining({
        path: ["location"],
        message: getEnglishText(
          "i18n.components.form_event_location.location_required"
        ),
      }),
    ]);
  });

  it("accepts the saved address and a pick from the current results", () => {
    expect(getErrors({ location: "__saved__" })).toEqual([]);

    locationData.value = [kremlinResult];
    expect(getErrors({ location: kremlinPick })).toEqual([]);
  });

  it("rejects a pick that is not in the current results", () => {
    locationData.value = [kremlinResult];

    expect(getErrors({ location: { ...kremlinPick, id: 7 } })).toEqual([
      expect.objectContaining({ path: ["location"] }),
    ]);
  });

  it.each([
    ["javascript:alert(1)", 1],
    ["data:text/html,hi", 1],
    ["not a link", 1],
    ["https://example.com/live", 0],
    ["http://example.com/live", 0],
  ])("checks the online link %s", (onlineLocationLink, errorCount) => {
    event = createMockEvent({
      id: "event-1",
      locationType: "online",
      physicalLocation: undefined,
      times: [],
    });

    expect(getErrors({ onlineLocationLink })).toHaveLength(errorCount);
  });

  it("shows the location error only once", () => {
    const wrapper = createWrapper();

    expect(
      wrapper.find('[data-name="location"] form-error-message-stub').exists()
    ).toBe(false);
  });

  it("submits the picked result's address, not the typed street", () => {
    locationData.value = [kremlinResult];
    event = createMockEvent({
      id: "event-1",
      locationType: "physical",
      onlineLocationLink: "",
      physicalLocation: undefined,
      times: [],
    });

    const wrapper = createWrapper();

    wrapper.findComponent({ name: "FormSearchLocation" }).props("handleSubmit")(
      {
        street: "kremlin",
        country: "ru",
        city: "Moscow",
      }
    );
    submitForm(wrapper, {
      location: kremlinPick,
    });

    expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
      location_type: "physical",
      location: {
        address_or_name: "Kremlin, Moscow, Russia",
        city: "Moscow",
        country_code: "ru",
        lat: "55.75",
        lon: "37.61",
        bbox: ["55.74", "55.76", "37.60", "37.62"],
      },
    });
  });
});
