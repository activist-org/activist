// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { fireEvent, screen, waitFor } from "@testing-library/vue";
import { beforeEach, describe, expect, it, vi } from "vitest";

import FormEventLocation from "../../../app/components/form/FormEventLocation.vue";
import { getEnglishText } from "../../../shared/utils/i18n";
import {
  createMockEvent,
  createMockPhysicalLocation,
} from "../../mocks/factories";
import render from "../../render";

const submitLabel = "i18n.components.modal_location_event.update_location";
const title = "i18n.components.modal_location_event.edit_event_location";
const locationRequired = getEnglishText(
  "i18n.components.form_event_location.location_required"
);
const linkInvalid = getEnglishText(
  "i18n.components.form_event_location.online_link_url"
);

const { locations } = vi.hoisted(() => ({
  locations: {} as { value: Record<string, unknown>[] | null },
}));

mockNuxtImport("useGetLocation", async () => {
  const { ref } = await import("vue");
  const data = ref<Record<string, unknown>[] | null>(null);
  Object.defineProperty(locations, "value", {
    get: () => data.value,
    set: (value) => (data.value = value),
  });
  return () => ({ data, pending: ref(false) });
});

const searchedAddress = { street: "kremlin", country: "ru", city: "Moscow" };
const stubs = {
  FormSearchLocation: {
    props: ["handleSubmit", "initialValues"],
    setup: (props: { handleSubmit: (values: unknown) => void }) => ({
      search: () => props.handleSubmit(searchedAddress),
    }),
    template: '<button data-testid="search-location" @click="search" />',
  },
};

const kremlinResult = {
  place_id: 42,
  display_name: "Kremlin, Moscow, Russia",
  lat: "55.75",
  lon: "37.61",
  boundingbox: ["55.74", "55.76", "37.60", "37.62"],
};

const handleSubmit = vi.fn();

const physicalEvent = (physicalLocation?: PhysicalLocation) =>
  createMockEvent({
    locationType: "physical",
    onlineLocationLink: "",
    physicalLocation,
  });
const onlineEvent = (onlineLocationLink = "https://example.com/live") =>
  createMockEvent({
    locationType: "online",
    onlineLocationLink,
    physicalLocation: undefined,
  });
const townHall = createMockPhysicalLocation({
  addressOrName: "Town Hall",
  countryCode: "it",
});

const renderForm = (event: CommunityEvent) =>
  render(FormEventLocation, {
    props: { event, handleSubmit, submitLabel, title },
    global: { stubs },
  });

const linkField = () =>
  screen.queryByRole("textbox", {
    name: new RegExp(
      getEnglishText("i18n.components.form_event_location.online_link")
    ),
  });
const submit = () =>
  fireEvent.click(
    screen.getByRole("button", { name: getEnglishText(submitLabel) })
  );
const search = () => fireEvent.click(screen.getByTestId("search-location"));
const pick = (name: string) =>
  fireEvent.click(screen.getByRole("radio", { name }));

beforeEach(() => {
  vi.clearAllMocks();
  locations.value = null;
});

describe("FormEventLocation", () => {
  it("renders the title", async () => {
    await renderForm(physicalEvent(townHall));

    expect(
      screen.getByRole("heading", { level: 2, name: getEnglishText(title) })
    ).toBeTruthy();
  });

  it("shows the location search form when the event is physical", async () => {
    await renderForm(physicalEvent(townHall));

    expect(screen.getByTestId("search-location")).toBeTruthy();
    expect(linkField()).toBeNull();
  });

  it("shows the online link field when the event is online", async () => {
    await renderForm(onlineEvent());

    expect(linkField()).toHaveProperty("value", "https://example.com/live");
    expect(screen.queryByTestId("search-location")).toBeNull();
  });

  it("opens on the online link when an event with a link has no location type", async () => {
    await renderForm({ ...onlineEvent(), locationType: undefined });

    expect(linkField()).not.toBeNull();
  });

  it("submits an online payload with only the link and type", async () => {
    await renderForm(onlineEvent());

    await fireEvent.update(linkField()!, "https://example.com/stream");
    await submit();

    await waitFor(() =>
      expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
        location_type: "online",
        online_location_link: "https://example.com/stream",
      })
    );
  });

  it.each([
    ["javascript:alert(1)", false],
    ["data:text/html,hi", false],
    ["not a link", false],
    ["https://example.com/live", true],
    ["http://example.com/live", true],
  ])("checks the online link %s", async (link, isValid) => {
    await renderForm(onlineEvent(""));

    await fireEvent.update(linkField()!, link);
    await submit();

    if (isValid) {
      await waitFor(() => expect(handleSubmit).toHaveBeenCalledOnce());
    } else {
      expect(await screen.findByText(linkInvalid)).toBeTruthy();
      expect(handleSubmit).not.toHaveBeenCalled();
    }
  });

  it("omits location when a physical event keeps its saved address", async () => {
    await renderForm(physicalEvent(townHall));

    await submit();

    await waitFor(() =>
      expect(handleSubmit).toHaveBeenCalledExactlyOnceWith({
        location_type: "physical",
      })
    );
  });

  it("tells the user once to pick a location when a physical event has none", async () => {
    await renderForm(physicalEvent());

    await submit();

    expect(await screen.findAllByText(locationRequired)).toHaveLength(1);
    expect(handleSubmit).not.toHaveBeenCalled();
  });

  it("submits the picked result's address, not the typed street", async () => {
    locations.value = [kremlinResult];
    await renderForm(physicalEvent());

    await search();
    await pick(kremlinResult.display_name);
    await submit();

    await waitFor(() =>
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
      })
    );
  });

  it("rejects a pick that is no longer in the results", async () => {
    locations.value = [kremlinResult];
    await renderForm(physicalEvent());
    await pick(kremlinResult.display_name);

    locations.value = [{ ...kremlinResult, place_id: 7 }];
    await submit();

    expect(await screen.findByText(locationRequired)).toBeTruthy();
    expect(handleSubmit).not.toHaveBeenCalled();
  });
});
