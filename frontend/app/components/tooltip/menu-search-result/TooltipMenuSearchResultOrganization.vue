<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <TooltipBase class="rounded-md" data-testid="menu-tooltip">
    <div class="space-y-2">
      <BtnAction
        v-if="organization && isUserSignedIn"
        @click="handleSupport"
        @keydown="handleTabPress(false, $event)"
        :ariaLabel="
          isSupportedByUser
            ? 'i18n.components.tooltip_menu_search_result_organization.remove_support_aria_label'
            : 'i18n._global.support_organization_aria_label'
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
        v-if="organization"
        @click="openModalSharePage({ organization: organization })"
        @keydown="handleTabPress(true, $event)"
        @keydown.enter="openModalSharePage({ organization: organization })"
        ariaLabel="i18n._global.share_organization_aria_label"
        class="flex max-h-10 w-full items-center"
        :cta="true"
        fontSize="lg"
        label="i18n._global.share"
        :rightIcon="IconMap.SHARE"
      />
    </div>
  </TooltipBase>
</template>

<script setup lang="ts">
const props = defineProps<{
  organization?: Organization;
}>();

const emit = defineEmits(["tab"]);
const { handleTabPress } = useTabNavigationEmit(emit);

const { openModal: openModalSharePage } = useModalHandlers("ModalSharePage");

// MARK: Support Functions

const { isUserSignedIn } = useUser();

const orgId = computed(() => props.organization?.id ?? "");
const { createSupport, deleteSupport } = useOrganizationSupportMutations(orgId);

const isSupportedByUser = computed(
  () => props.organization?.isSupportedByUser ?? false
);

const handleSupport = () => {
  if (isSupportedByUser.value) return deleteSupport();
  createSupport();
};
</script>
