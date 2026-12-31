<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <ModalBase :modalName="modalName">
    <FormEventLocation
      v-if="event"
      :event="event"
      :handleSubmit="handleSubmit"
      :isLoading="updateLoading"
    />
  </ModalBase>
</template>

<script setup lang="ts">
const modalName = "ModalLocationEvent";
const { handleCloseModal } = useModalHandlers(modalName);

const props = defineProps<{
  entityId: string;
}>();

const eventId = computed(() => props.entityId);

const { data: event } = useGetEvent(eventId);
const { update, updateLoading } = useEventMutations({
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
