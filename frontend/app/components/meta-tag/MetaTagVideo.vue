<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <MetaTag :iconName="IconMap.VIDEO" :value="link" />
</template>

<script setup lang="ts">
defineProps<{
  link: string;
  iconSize?: string;
}>();
</script>
