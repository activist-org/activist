<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<!-- Note: This file doesn't use ModalBase, so we handle modal events in the script block below. -->
<template>
  <button
    v-if="type === 'icon'"
    @click="handleOpenModal()"
    @keydown.enter="handleOpenModal()"
    :aria-label="t('i18n.components.modal_qr_code_btn.open_modal_aria_label')"
    class="elem-on-card-style absolute right-0 flex size-10 cursor-pointer items-center justify-center rounded-md text-primary-text focus-brand sm:size-16"
  >
    <div class="sm:hidden">
      <Icon
        :alt="t('i18n.components.modal_qr_code_btn.img_alt_text')"
        class="-mb-1"
        :name="IconMap.QR_CODE"
        size="2em"
      />
    </div>
    <div class="hidden sm:block">
      <Icon
        :alt="t('i18n.components.modal_qr_code_btn.img_alt_text')"
        class="-mb-1"
        :name="IconMap.QR_CODE"
        size="3em"
      />
    </div>
  </button>
  <div v-else>
    <MetaTagSocialMedia
      @click="handleOpenModal()"
      @keydown.enter="handleOpenModal()"
      @keydown.space.prevent="handleOpenModal()"
      class="dark:hover:distinct-text text-primary-text focus-brand hover:text-distinct-text"
      :iconName="IconMap.QR_CODE"
      iconSize="1.5em"
      :text="t('i18n.components.modal_qr_code_btn.qr_code')"
      role="button"
      tabindex="0"
    />
    <p
      v-if="reasonForSuggesting"
      class="mt-[2px] text-xs italic text-distinct-text"
      role="note"
    >
      {{ reasonForSuggesting }}
    </p>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  type: "icon" | "meta-tag";
  reasonForSuggesting: string;
  firstParagraph: string;
  linkUrl: string;
  name?: string;
  secondParagraph?: string;
  fileName?: string;
}>();

const { t } = useI18n();

const { openModal } = useModalHandlers("ModalQRCode");

function handleOpenModal() {
  openModal({
    firstParagraph: props.firstParagraph,
    linkUrl: props.linkUrl,
    name: props.name,
    secondParagraph: props.secondParagraph,
    fileName: computedFileName.value,
  });
}

const computedFileName = computed(() => {
  if (props.fileName) return props.fileName;
  return "qr_code_" + (props.name ?? "").toLowerCase().replaceAll(" ", "_");
});
</script>
