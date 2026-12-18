<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <TooltipBase class="rounded-md" data-testid="menu-tooltip">
    <div class="flex-col space-y-2">
      <BtnAction
        @click="toggleEventSupport"
        @keydown="handleTabPress(false, $event)"
        class="flex max-h-10 w-full"
        :cta="true"
        :hideLabelOnMobile="false"
        label="i18n._global.support"
        leftIcon="IconSupport"
        fontSize="lg"
        :ariaLabel="isEventSupported ? i18n._global.unsupport_event_aria_label : i18n._global.support_event_aria_label"
      />
      <!-- <BtnAction
        class="flex max-h-10 w-full items-center"
        :cta="true"
        label="i18n.components.tooltip_menu_search_result_event.attend"
        leftIcon="IconJoin"
        fontSize="lg"
        ariaLabel="i18n.components.tooltip_menu_search_result_event.attend_aria_label"
      /> -->
      <BtnAction
        @click="openModalSharePage({ event: event })"
        @keydown="handleTabPress(true, $event)"
        @keydown.enter="openModalSharePage({ event: event })"
        ariaLabel="i18n._global.share_event_aria_label"
        class="flex max-h-10 w-full items-center"
        :cta="true"
        fontSize="lg"
        label="i18n._global.share"
        :rightIcon="IconMap.SHARE"
      />
      <BtnAction
        @click="downloadCalendarEntry"
        ariaLabel="i18n._global.subscribe_to_event_aria_label"
        class="flex max-h-10 w-full items-center"
        :cta="true"
        fontSize="lg"
        :hideLabelOnMobile="false"
        label="i18n._global.subscribe"
        :rightIcon="IconMap.DATE"
      />
    </div>
  </TooltipBase>
</template>

<script setup lang="ts">
import { createEventUserSupport, deleteEventUserSupport } from "#services/event/support";

const props = defineProps<{
  event: CommunityEvent;
}>();

const emit = defineEmits(["tab"]);
const { handleTabPress } = useTabNavigationEmit(emit);

const { downloadEventCalendar } = useDownloadEventCalendar();
const downloadCalendarEntry = () => downloadEventCalendar(props.event.id);

const { openModal: openModalSharePage } = useModalHandlers("ModalSharePage");

const isEventSupported = computed(() => props.event.isSupportedByUser ?? false);

const toggleEventSupport = async () => {
  if (isEventSupported.value) {
    await deleteEventUserSupport(props.event.id);
  } else {
    await createEventUserSupport(props.event.id);
  }
  isEventSupported.value = !isEventSupported.value;
};
</script>
