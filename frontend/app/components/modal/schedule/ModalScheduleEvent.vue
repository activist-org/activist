<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <ModalBase :modalName="modalName">
    <FormEventSchedule
      v-if="event"
      :event="event"
      :handleSubmit="handleSubmit"
      :isLoading="loadingUpdateEvent"
      submitLabel="i18n.components.modal_schedule_event.update_schedule"
      title="i18n.components.modal_schedule_event.edit_event_schedule"
    />
  </ModalBase>
</template>

<script setup lang="ts">
const modalName = "ModalScheduleEvent";
const { handleCloseModal } = useModalHandlers(modalName);

const props = defineProps<{
  entityId: string;
}>();

const eventId = computed(() => props.entityId);

const { data: event } = useGetEvent(eventId);
const { update, loadingUpdateEvent } = useEventMutations({
  update: {
    onSuccess: () => {
      handleCloseModal();
    },
  },
});

function handleSubmit(values: UpdateEventDetailsInput) {
  update({ eventId: props.entityId, data: values });
}
</script>
