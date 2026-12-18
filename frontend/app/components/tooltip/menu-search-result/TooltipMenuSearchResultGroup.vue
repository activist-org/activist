<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <TooltipBase class="rounded-md" data-testid="menu-tooltip">
    <div class="space-y-2">
<BtnAction
        v-if="group"
        @click="toggleGroupSupport"
        @keydown="handleTabPress(false, $event)"
        class="flex max-h-10 w-full"
        :cta="true"
        label="i18n._global.support"
        leftIcon="IconSupport"
        fontSize="lg"
        ariaLabel="i18n._global.support_organization_aria_label"
      />
      <!-- <BtnRouteInternal
        class="flex max-h-10 w-full"
        :cta="true"
        label="i18n.components.tooltip.menu_search_result._global.join"
        leftIcon="IconJoin"
        linkTo="/"
        fontSize="lg"
        ariaLabel="i18n._global.join_organization_aria_label"
      /> -->
      <BtnAction
        v-if="group"
        @click="openModalSharePage({ group: group })"
        @keydown="handleTabPress(true, $event)"
        @keydown.enter="openModalSharePage({ group: group })"
        ariaLabel="i18n._global.share_organization_aria_label"
        class="flex max-h-10 w-full items-center"
        :cta="true"
        data-testid="share-button"
        fontSize="lg"
        label="i18n._global.share"
        :rightIcon="IconMap.SHARE"
      />
    </div>
  </TooltipBase>
</template>

<script setup lang="ts">
defineProps<{
  group?: Group;
}>();

const emit = defineEmits(["tab"]);
const { handleTabPress } = useTabNavigationEmit(emit);

const { openModal: openModalSharePage } = useModalHandlers("ModalSharePage");

const toggleGroupSupport = () => {
  // Group support toggling to be implemented with backend in future
};
</script>
