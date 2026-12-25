<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <button
    v-if="canDeleteEntity"
    aria-labelledby="icon-delete-label"
    class="cursor-pointer text-action-red focus-brand hover:text-distinct-text"
    data-testid="icon-delete"
  >
    <Icon :name="IconMap.TRASH" size="1.2em" />
    <span id="icon-delete-label" hidden>{{
      t("i18n.components.icon_delete.aria_label_alt_text")
    }}</span>
  </button>
</template>

<script setup lang="ts">
const props = defineProps<{
  entity?: Entity | null;
}>();

const { t } = useI18n();
const { canDelete } = useUser();
const canDeleteEntity = computed(() => canDelete(props.entity ?? undefined));
</script>
