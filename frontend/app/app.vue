<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <NuxtRouteAnnouncer />
  <NuxtLayout>
    <Toaster :richColors="true" :theme="isDark ? 'dark' : 'light'" />
    <ModalProvider />
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
import { useMagicKeys, whenever } from "@vueuse/core";
import { Toaster } from "vue-sonner";

const { isUserSignedIn } = useUser();

const { openModal: openModalCommandPalette } = useModalHandlers(
  "ModalCommandPalette"
);

useHead({
  titleTemplate: (titleChunk: string | undefined) => {
    return titleChunk ? `${titleChunk} • activist` : "activist";
  },
});

// Handle ctrl / meta keystrokes to open modal.
const { isMacOS } = useDevice();

const { meta_k, ctrl_k } = useMagicKeys({
  passive: false,
  onEventFired(e) {
    if (e.key === "k" && (e.metaKey || e.ctrlKey) && e.type === "keydown")
      e.preventDefault();
  },
});

const colorMode = useColorMode();
const isDark = computed(() => colorMode.value === "dark");
const paletteData = computed(() =>
  commandPaletteData.filter(
    (command) => command.path != "home" || isUserSignedIn.value
  )
);

whenever(meta_k ?? ref(false), () => {
  if (isMacOS) {
    openModalCommandPalette({
      paletteData: paletteData,
    });
  }
});
whenever(ctrl_k ?? ref(false), () => {
  if (!isMacOS) {
    openModalCommandPalette({
      paletteData: paletteData,
    });
  }
});
</script>
