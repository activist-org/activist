<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <div class="flex flex-col gap-y-6">
    <h2 v-if="title">
      {{ t(title) }}
    </h2>

    <div class="px-4 sm:px-6 md:px-8 xl:px-24 2xl:px-36">
      <!-- prettier-ignore-attribute :initial-values -->
      <Form
        id="event-schedule-edit"
        @submit="submitSchedule"
        class="space-y-4"
        :initial-values="(initialValues as Record<string, unknown>)"
        :isLoading="isLoading"
        :schema="schema"
        :submit-aria-label="submitLabel"
        :submit-label="t(submitLabel)"
      >
        <FormListItem
          v-slot="{ fields, push, remove, error }"
          :label="t('i18n.components.form_event_schedule.schedule')"
          name="times"
        >
          <!-- Form submits on Enter, which the buttons and calendars here use. -->
          <div @keydown.enter.stop class="mt-2 space-y-3">
            <div
              v-for="(field, idx) in fields.value"
              :key="field.key"
              :aria-label="
                t('i18n.components.form_event_schedule.day', { day: idx + 1 })
              "
              class="flex flex-col gap-4 rounded-md border border-section-div p-3 sm:flex-row sm:items-center"
              :data-testid="`event-time-${idx}`"
              role="group"
            >
              <FormItem
                v-slot="{ id, value, handleChange, handleBlur }"
                :name="`times.${idx}.allDay`"
              >
                <FormCheckbox
                  :id="id"
                  @blur="handleBlur"
                  @update:model-value="handleChange"
                  :data-testid="`event-time-all-day-${idx}`"
                  :label="t('i18n.components.form_event_schedule.all_day')"
                  :model-value="value.value as boolean"
                />
              </FormItem>
              <div
                :aria-label="t('i18n.components.form_event_schedule.starts')"
                class="w-full flex-1"
                role="group"
              >
                <FormItem
                  v-slot="{ id, value, handleChange, errorMessage }"
                  :label="t('i18n.components.form_event_schedule.starts')"
                  :name="`times.${idx}.start`"
                >
                  <FormDateTime
                    :id="id"
                    @update:modelValue="handleChange"
                    :hasError="!!errorMessage.value"
                    is24hr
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
                  :label="t('i18n.components.form_event_schedule.ends')"
                  :name="`times.${idx}.end`"
                >
                  <FormDateTime
                    :id="id"
                    @update:modelValue="handleChange"
                    :hasError="!!errorMessage.value"
                    is24hr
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
                :entity="event"
                type="button"
              />
            </div>
            <FormErrorMessage :message="error" />
            <BtnAction
              @click="addScheduleRow(push, fields)"
              ariaLabel="i18n.components.form_event_schedule.add_day_aria_label"
              :cta="true"
              fontSize="base"
              label="i18n.components.form_event_schedule.add_day"
              type="button"
            />
          </div>
        </FormListItem>
      </Form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { z } from "zod";

const props = defineProps<{
  event: CommunityEvent;
  handleSubmit: (values: UpdateEventDetailsInput) => void;
  submitLabel: string;
  title?: string;
  isLoading?: boolean;
}>();

const { t } = useI18n();

const initialValues = computed(() => ({
  times: eventTimesToFormRows(props.event.times ?? []),
}));

const schema = z.object({
  times: z
    .array(
      z.object({
        allDay: z.boolean(),
        start: z.date(),
        end: z.date().optional(),
      })
    )
    .min(1, t("i18n._global.required"))
    .refine((rows) => hasValidTimeRanges(rows), {
      message: t("i18n.components.form_event_schedule.invalid_time_range"),
    })
    .refine((rows) => !hasOverlappingTimes(rows), {
      message: t("i18n.components.form_event_schedule.overlapping_times"),
    }),
});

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

const submitSchedule = (values: Record<string, unknown>) => {
  props.handleSubmit({
    times: formRowsToEventTimeInput(values.times as EventScheduleRow[]),
  });
};
</script>
