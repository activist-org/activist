<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <NuxtLink
    v-if="to"
    class="font-md group relative flex w-full basis-full items-center justify-center rounded-md text-left text-sm transition duration-200 focus-brand"
    :class="{
      'style-menu-option-cta': selected,
      'style-menu-option': !selected && isAddStyles,
      'p-2': isAddStyles,
    }"
    :to="isExternal ? to : localePath(`${to}`)"
    :target="isExternal ? '_blank' : undefined"
    :rel="isExternal ? 'noopener noreferrer' : undefined"
  >
    <slot />
  </NuxtLink>
  <button
    v-else
    class="font-md group relative flex w-full basis-full cursor-pointer items-center justify-center rounded-md text-left text-sm transition duration-200 focus-brand"
    :class="{
      'style-menu-option-cta': selected,
      'style-menu-option': !selected && isAddStyles,
      'p-2': isAddStyles,
    }"
    type="button"
  >
    <slot />
  </button>
</template>

<script setup lang="ts">
export interface Props {
  to?: string;
  selected: boolean;
  isAddStyles?: boolean;
}

const props = withDefaults(defineProps<Props>(), {
  isAddStyles: true,
});

const localePath = useLocalePath();
const isExternal = computed(() => /^https?:\/\//.test(props.to ?? ""));
</script>
