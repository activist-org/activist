<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <ModalBase :modalName="modalName">
    <div v-if="event" class="flex flex-col gap-y-6">
      <h3 class="font-display text-xl">
        {{ t("i18n.components.modal_details_event.edit_event_details") }}
      </h3>

      <div class="px-4 sm:px-6 md:px-8 xl:px-24 2xl:px-36">
        <p class="font-medium text-primary-text">
          {{ t("i18n._global.organizations") }}
        </p>
        <p class="text-distinct-text">
          {{ organizationNames }}
        </p>
      </div>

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
          id="event-details-edit"
          @submit="handleSubmit"
          class="space-y-4"
          :initial-values="(initialValues as Record<string, unknown>)"
          :isLoading="updateLoading"
          :schema="schema"
          :submit-label="
            t('i18n.components.modal_details_event.update_details')
          "
        >
          <FormItem
            v-if="locationType === 'online'"
            v-slot="{ id, handleChange, handleBlur, errorMessage, value }"
            :label="t('i18n.components.modal_details_event.online_link')"
            name="onlineLocationLink"
          >
            <!-- prettier-ignore-attribute :modelValue -->
            <FormTextInput
              :id="id"
              @blur="handleBlur"
              @input="handleChange"
              :hasError="!!errorMessage.value"
              :label="t('i18n.components.modal_details_event.online_link')"
              :modelValue="(value.value as string)"
            />
          </FormItem>

          <FormItem
            v-if="locationType === 'physical'"
            v-slot="{ id, handleChange, value, errorMessage }"
            :label="t('i18n.components.modal_details_event.location')"
            name="location"
          >
            <FormRadioGroup
              :id="id"
              @update:model-value="
                (selectedValue) => {
                  handleChange(selectedValue);
                  onLocationPicked(selectedValue);
                }
              "
              :model-value="value.value as string"
              :options="locationOptions"
              :vertical="true"
            />
            <span v-if="showNoLocationResults" class="error-text text-sm">
              {{ t("i18n.components.modal_details_event.location_no_results") }}
            </span>
            <FormErrorMessage :message="errorMessage.value" />
          </FormItem>

          <FormListItem
            v-slot="{ fields, push, remove, error }"
            :label="t('i18n.components.modal_details_event.schedule')"
            name="times"
          >
            <div class="mt-2 space-y-3">
              <li
                v-for="(field, idx) in fields.value"
                :key="field.key"
                class="flex flex-col gap-4 rounded-md border border-section-div p-3 sm:flex-row sm:items-center"
                :data-testid="`event-time-${idx}`"
              >
                <FormItem
                  v-slot="{ id, handleChange, handleBlur }"
                  :name="`times.${idx}.allDay`"
                >
                  <FormCheckbox
                    :id="id"
                    @blur="handleBlur"
                    @update:model-value="handleChange"
                    :data-testid="`event-time-all-day-${idx}`"
                    :label="t('i18n.components.modal_details_event.all_day')"
                  />
                </FormItem>
                <div class="w-full flex-1">
                  <FormItem
                    v-slot="{ id, value, handleChange, errorMessage }"
                    :label="t('i18n.components.modal_details_event.starts')"
                    :name="`times.${idx}.start`"
                  >
                    <FormDateTime
                      :id="id"
                      @update:modelValue="handleChange"
                      :hasError="!!errorMessage.value"
                      is24Hr
                      :mode="
                        (field.value as EventScheduleRow).allDay
                          ? 'date'
                          : 'dateTime'
                      "
                      :model-value="value.value as Date"
                      timezone="UTC"
                    />
                  </FormItem>
                </div>
                <div
                  v-if="!(field.value as EventScheduleRow).allDay"
                  class="w-full flex-1"
                >
                  <FormItem
                    v-slot="{ id, value, handleChange, errorMessage }"
                    :label="t('i18n.components.modal_details_event.ends')"
                    :name="`times.${idx}.end`"
                  >
                    <FormDateTime
                      :id="id"
                      @update:modelValue="handleChange"
                      :hasError="!!errorMessage.value"
                      is24Hr
                      mode="dateTime"
                      :model-value="value.value as Date"
                      timezone="UTC"
                    />
                  </FormItem>
                </div>
                <IconDelete
                  v-if="fields.value.length > 1"
                  @click="remove(idx)"
                  :data-testid="`event-time-remove-${idx}`"
                  type="button"
                />
              </li>
              <FormErrorMessage :message="error" />
              <BtnAction
                @click="addScheduleRow(push, fields)"
                ariaLabel="i18n.components.modal_details_event.add_day_aria_label"
                :cta="true"
                fontSize="base"
                label="i18n.components.modal_details_event.add_day"
                type="button"
              />
            </div>
          </FormListItem>
        </Form>
      </div>
    </div>
  </ModalBase>
</template>

<script setup lang="ts">
import { z } from "zod";

const modalName = "ModalDetailsEvent";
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
const selectedLocationName = ref("");

const organizationNames = computed(() =>
  (event.value?.orgs ?? []).map((org) => org.name).join(", ")
);

const hasSavedLocation = computed(() => !!event.value?.physicalLocation);
const locationInitialValues = computed(() => ({
  country:
    query.value?.countrycodes ??
    event.value?.physicalLocation?.countryCode ??
    "",
  city: query.value?.city ?? event.value?.physicalLocation?.city ?? "",
  street:
    selectedLocationName.value ||
    query.value?.street ||
    event.value?.physicalLocation?.addressOrName ||
    "",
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
  times: eventTimesToFormRows(event.value?.times ?? []),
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

const timesSchema = z
  .array(
    z.object({
      allDay: z.boolean(),
      start: z.date(),
      end: z.date().optional(),
    })
  )
  .min(1, t("i18n._global.required"))
  .refine((rows) => hasValidTimeRanges(rows), {
    message: t("i18n.components.modal_details_event.invalid_time_range"),
  })
  .refine((rows) => !hasOverlappingTimes(rows), {
    message: t("i18n.components.modal_details_event.overlapping_times"),
  });

const locationValueSchema = z.union([
  z.literal(SAVED_LOCATION),
  z.object({
    id: z.union([z.string(), z.number()]),
    lat: z.number(),
    lon: z.number(),
    bbox: z.array(z.string()),
  }),
]);

const schema = z
  .object({
    onlineLocationLink: z.string().optional(),
    location: locationValueSchema.optional(),
    times: timesSchema,
  })
  .superRefine((values, ctx) => {
    if (locationType.value === "online") {
      if (!z.string().url().safeParse(values.onlineLocationLink).success) {
        ctx.addIssue({
          code: "custom",
          message: t("i18n.components.modal_details_event.online_link_url"),
          path: ["onlineLocationLink"],
        });
      }
    } else if (!hasSavedLocation.value && !values.location) {
      ctx.addIssue({
        code: "custom",
        message: t("i18n._global.required"),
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

const onLocationPicked = (value: unknown) => {
  const selected = findSelectedOption(value);
  if (selected) {
    selectedLocationName.value = selected.label;
  }
};

const onLocationTypeChange = (val: unknown) => {
  locationType.value = val as "physical" | "online";
};

const addScheduleRow = (
  push: (row: EventScheduleRow) => void,
  fields: { value: { value: unknown }[] }
) => {
  push(
    makeScheduleRow(
      fields.value.map((field) => field.value as EventScheduleRow)
    )
  );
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
    times: formRowsToEventTimeInput(values.times as EventScheduleRow[]),
  };

  if (locationType.value === "online") {
    payload.online_location_link = values.onlineLocationLink as string;
  } else {
    const location = values.location;
    if (
      location &&
      location !== SAVED_LOCATION &&
      typeof location === "object"
    ) {
      const picked = location as {
        id: string | number;
        lat: number;
        lon: number;
        bbox: string[];
      };
      const selected = findSelectedOption(picked);
      payload.location = {
        address_or_name: selected?.label ?? query.value?.street ?? "",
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

watch(
  () => event.value?.locationType,
  (type) => {
    if (type) {
      locationType.value = type;
    }
  },
  { immediate: true }
);
</script>
