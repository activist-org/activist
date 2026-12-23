<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <TooltipBase class="rounded-md" data-testid="menu-tooltip">
    <div class="flex-col space-y-2">
      <BtnAction
        v-if="isUserSignedIn"
        @click="handleSupport"
        @keydown="handleTabPress(false, $event)"
        :ariaLabel="
          isSupportedByUser
            ? 'i18n.components.tooltip_menu_search_result_event.remove_support_aria_label'
            : 'i18n._global.support_event_aria_label'
        "
        class="flex max-h-10 w-full items-center"
        :cta="true"
        fontSize="lg"
        :label="
          isSupportedByUser
            ? 'i18n.components.tooltip.menu_search_result._global.remove_support'
            : 'i18n._global.support'
        "
        leftIcon="IconSupport"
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
const props = defineProps<{
  event: CommunityEvent;
}>();

const emit = defineEmits(["tab"]);
const { handleTabPress } = useTabNavigationEmit(emit);

const { downloadEventCalendar } = useDownloadEventCalendar();
const downloadCalendarEntry = () => downloadEventCalendar(props.event.id);

const { openModal: openModalSharePage } = useModalHandlers("ModalSharePage");

// MARK: Support Functions

const { isUserSignedIn } = useUser();

const eventId = computed(() => props.event.id);
const { createSupport, deleteSupport } = useEventSupportMutations(eventId);

const isSupportedByUser = computed(
  () => props.event.isSupportedByUser ?? false
);

const handleSupport = () => {
  if (isSupportedByUser.value) return deleteSupport();
  createSupport();
};
</script>
