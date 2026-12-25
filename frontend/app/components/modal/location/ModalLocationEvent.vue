<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <ModalBase :modalName="modalName">
    <div v-if="event" class="flex flex-col gap-y-6">
      <h3 class="font-display text-xl">
        {{ t("i18n.components.modal_location_event.edit_event_location") }}
      </h3>

      <div class="px-4 sm:px-6 md:px-8 xl:px-24 2xl:px-36">
        <!-- prettier-ignore-attribute :modelValue -->
        <FormSelectorRadio
          @update:modelValue="onLocationTypeChange"
          :modelValue="locationType"
          :options="locationTypeOptions"
        />
      </div>

      <FormSearchLocation
        v-if="locationType === 'physical'"
        :handle-submit="handleSubmitLocation"
        :initial-values="locationInitialValues"
      />

      <div class="px-4 sm:px-6 md:px-8 xl:px-24 2xl:px-36">
        <!-- prettier-ignore-attribute :initial-values -->
        <Form
          id="event-location-edit"
          @submit="handleSubmit"
          class="space-y-4"
          :initial-values="(initialValues as Record<string, unknown>)"
          :isLoading="updateLoading"
          :schema="schema"
          submit-aria-label="i18n.components.modal_location_event.update_location"
          :submit-label="
            t('i18n.components.modal_location_event.update_location')
          "
        >
          <FormItem
            v-if="locationType === 'online'"
            v-slot="{ id, handleChange, handleBlur, errorMessage, value }"
            :label="t('i18n.components.modal_location_event.online_link')"
            name="onlineLocationLink"
          >
            <!-- prettier-ignore-attribute :modelValue -->
            <FormTextInput
              :id="id"
              @blur="handleBlur"
              @input="handleChange"
              :hasError="!!errorMessage.value"
              :label="t('i18n.components.modal_location_event.online_link')"
              :modelValue="(value.value as string)"
            />
          </FormItem>

          <FormItem
            v-if="locationType === 'physical'"
            v-slot="{ id, handleChange, value }"
            :label="t('i18n.components.modal_location_event.location')"
            name="location"
          >
            <FormRadioGroup
              :id="id"
              @update:model-value="handleChange"
              :model-value="value.value as string"
              :options="locationOptions"
              :vertical="true"
            />
            <span v-if="showNoLocationResults" class="error-text text-sm">
              {{
                t("i18n.components.modal_location_event.location_no_results")
              }}
            </span>
          </FormItem>
        </Form>
      </div>
    </div>
  </ModalBase>
</template>

<script setup lang="ts">
import { z } from "zod";

const modalName = "ModalLocationEvent";
const { handleCloseModal } = useModalHandlers(modalName);

const props = defineProps<{
  entityId: string;
}>();

const { t } = useI18n();

const eventId = computed(() => props.entityId);
const { data: event } = useGetEvent(eventId);

const SAVED_LOCATION = "__saved__";

const locationType = ref<"physical" | "online">("physical");
const query = ref<Record<string, string> | null>(null);
const searchOptions = ref<RadioOption[]>([]);

const hasSavedLocation = computed(() => !!event.value?.physicalLocation);
const locationInitialValues = computed(() => ({
  country:
    query.value?.countrycodes ??
    event.value?.physicalLocation?.countryCode ??
    "",
  city: query.value?.city ?? event.value?.physicalLocation?.city ?? "",
  street:
    query.value?.street ?? event.value?.physicalLocation?.addressOrName ?? "",
}));

const locationOptions = computed<RadioOption[]>(() => {
  if (searchOptions.value.length) {
    return searchOptions.value;
  }
  const saved = event.value?.physicalLocation?.addressOrName;
  return saved ? [{ label: saved, value: SAVED_LOCATION }] : [];
});

const initialValues = computed(() => ({
  onlineLocationLink: event.value?.onlineLocationLink ?? "",
  location: hasSavedLocation.value ? SAVED_LOCATION : undefined,
}));

const locationTypeOptions = [
  {
    value: "physical",
    key: "PHYSICAL",
    content: t("i18n.components._global.location_type_physical"),
    aria_label: "i18n.components._global.location_type_physical_aria_label",
    class: "text-nowrap",
  },
  {
    value: "online",
    key: "ONLINE",
    content: t("i18n.components._global.location_type_online"),
    aria_label: "i18n.components._global.location_type_online_aria_label",
    class: "text-nowrap",
  },
];

const locationValueSchema = z.union([
  z.literal(SAVED_LOCATION),
  z.object({
    id: z.union([z.string(), z.number()]),
    lat: z.number(),
    lon: z.number(),
    bbox: z.array(z.string()),
  }),
]);

const isWebLink = (value?: string) =>
  z.string().url().safeParse(value).success &&
  /^https?:$/.test(new URL(value!).protocol);

const isCurrentLocation = (value: unknown) =>
  value === SAVED_LOCATION
    ? !searchOptions.value.length
    : !!findSelectedOption(value);

const schema = z
  .object({
    onlineLocationLink: z.string().optional(),
    location: locationValueSchema.optional(),
  })
  .superRefine((values, ctx) => {
    if (locationType.value === "online") {
      if (!isWebLink(values.onlineLocationLink)) {
        ctx.addIssue({
          code: "custom",
          message: t("i18n.components.modal_location_event.online_link_url"),
          path: ["onlineLocationLink"],
        });
      }
    } else if (!isCurrentLocation(values.location)) {
      ctx.addIssue({
        code: "custom",
        message: t("i18n.components.modal_location_event.location_required"),
        path: ["location"],
      });
    }
  });

const findSelectedOption = (value: unknown) => {
  if (!value || typeof value !== "object" || !("id" in value)) {
    return undefined;
  }
  const { id } = value as { id: string | number };
  return searchOptions.value.find(
    (option) => typeof option.value === "object" && option.value.id === id
  );
};

const onLocationTypeChange = (val: unknown) => {
  locationType.value = val as "physical" | "online";
};

const handleSubmitLocation = (values: unknown) => {
  const typed = values as FormDataLocation;
  query.value = {
    street: typed.street,
    countrycodes: typed.country,
    city: typed.city,
  };
};

const { data: potentialLocations, pending: locationPending } =
  useGetLocation(query);
watch(
  potentialLocations,
  () => {
    searchOptions.value = (potentialLocations.value ?? []).map((loc) => ({
      label: loc.display_name,
      value: {
        id: loc.place_id,
        lat: parseFloat(loc.lat),
        lon: parseFloat(loc.lon),
        bbox: loc.boundingbox,
      },
    }));
  },
  { immediate: true }
);

const showNoLocationResults = computed(
  () =>
    !!query.value &&
    !locationPending.value &&
    Array.isArray(potentialLocations.value) &&
    potentialLocations.value.length === 0
);

const { update, updateLoading } = useEventMutations({
  update: {
    onSuccess: () => {
      handleCloseModal();
    },
  },
});

const handleSubmit = (values: Record<string, unknown>) => {
  if (!event.value) {
    return;
  }

  const payload: UpdateEventDetailsInput = {
    location_type: locationType.value,
  };

  if (locationType.value === "online") {
    payload.online_location_link = values.onlineLocationLink as string;
  } else {
    const selected = findSelectedOption(values.location);
    if (selected) {
      const picked = selected.value as unknown as {
        lat: number;
        lon: number;
        bbox: string[];
      };
      payload.location = {
        address_or_name: formatSearchAddress(selected.label),
        city: query.value?.city ?? "",
        country_code: query.value?.countrycodes ?? "",
        lat: String(picked.lat),
        lon: String(picked.lon),
        bbox: picked.bbox,
      };
    }
  }

  update({ eventId: event.value.id, data: payload });
};

// Events made in the create flow can have no location type.
const savedLocationType = computed(
  () =>
    event.value?.locationType ||
    (event.value?.onlineLocationLink ? "online" : "physical")
);
watch(
  savedLocationType,
  (type) => {
    locationType.value = type;
  },
  { immediate: true }
);
</script>
