<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<template>
  <div
    id="search"
    v-if="location == searchBarLocation"
    class="mx-2 flex grow select-none items-center justify-between rounded-md bg-layer-2 py-1 pl-3 text-left text-distinct-text transition duration-200 elem-shadow-sm focus-within:mb-[-3px] focus-within:border-2 focus-within:border-link-text"
  >
    <div class="flex items-center space-x-2 pl-1">
      <Icon class="my-1 size-4 shrink-0" :name="IconMap.SEARCH" size="1em" />
      <Transition name="search">
        <div
          v-show="
            sidebar.collapsed == false || sidebar.collapsedSwitch == false
          "
        >
          <label class="sr-only" :for="searchInputId">
            {{ t("i18n._global.search") }}
          </label>
          <input
            :id="searchInputId"
            ref="input"
            @blur="onFocusLost"
            @focus="onFocus"
            @input="handleChange"
            class="h-5 w-16 bg-transparent outline-none"
            :class="{ 'focus:w-5/6': isInputFocused }"
            :placeholder="t('i18n._global.search')"
            type="text"
            :value="localValue"
          />
        </div>
      </Transition>
    </div>
    <Transition name="shortcuts">
      <div
        v-show="sidebar.collapsed == false || sidebar.collapsedSwitch == false"
        ref="hotkeyIndicators"
        class="transition-duration-200 flex space-x-1 pr-1 transition-opacity"
      >
        <div
          v-tooltip="t('i18n.components.search_bar.slash_tooltip_label')"
          class="flex rounded-md bg-highlight px-2 py-0.5"
        >
          <!-- prettier-ignore -->
          <p class="-mt-[0.075rem] text-sm text-distinct-text">
            /
          </p>
        </div>
        <div
          v-if="isMacOS"
          v-tooltip="t('i18n.components.search_bar.command_tooltip_label')"
          class="flex rounded-md bg-highlight px-2 py-0.5"
        >
          <!-- prettier-ignore -->
          <p class="text-sm text-distinct-text">
            ⌘k
          </p>
        </div>
        <div
          v-else
          v-tooltip="t('i18n.components.search_bar.control_tooltip_label')"
          class="flex rounded-md bg-highlight px-2 py-0.5"
        >
          <!-- prettier-ignore -->
          <p class="text-sm text-distinct-text">
            ⌃k
          </p>
        </div>
      </div>
    </Transition>
  </div>
  <div
    id="search"
    v-else
    class="relative inline-flex select-none items-center space-x-2 rounded-md border border-distinct-text bg-layer-2 py-1 pl-3 pr-[0.625rem] text-left text-distinct-text focus-within:border-2 focus-within:border-cta-orange dark:border-distinct-text dark:focus-within:border-cta-orange"
  >
    <Icon
      id="search-toggle"
      @click="emit('on-search-toggle')"
      class="my-1 size-4 shrink-0"
      :name="expanded ? `${IconMap.X_LG}` : `${IconMap.SEARCH}`"
      size="1em"
    />
    <label class="sr-only md:not-sr-only" :for="searchInputId">
      {{ t("i18n._global.search") }}
    </label>
    <input
      :id="searchInputId"
      @input="handleChange"
      class="bg-transparent focus:outline-none"
      :class="{ hidden: !expanded }"
      :placeholder="t('i18n._global.search')"
      type="text"
      :value="localValue"
    />
    <Icon v-if="expanded" class="absolute right-3" :name="IconMap.FILTER" />
  </div>
</template>

<script setup lang="ts">
import { useActiveElement, useMagicKeys, whenever } from "@vueuse/core";
import { useId } from "vue";

export interface Props {
  location: SearchBarLocationType;
  expanded?: boolean;
  modelValue?: string;
}

const { t } = useI18n();
const sidebar = useSidebar();
const { isMacOS } = useDevice();
const activeElement = useActiveElement();

const props = withDefaults(defineProps<Props>(), {
  expanded: false,
});
const searchBarLocation = SearchBarLocation.SIDEBAR;
const localValue = ref(props.modelValue || "");
watch(
  props,
  (newVal) => {
    localValue.value = newVal.modelValue || "";
  },
  { immediate: true }
);

const searchInputId = `search-input-${useId()}`;
const input = ref();
const hotkeyIndicators = ref();
const isInputFocused = ref(false);
const notUsingTextEditor = computed(
  () =>
    !activeElement.value?.classList?.contains("tiptap") &&
    activeElement.value?.tagName !== "INPUT" &&
    activeElement.value?.tagName !== "TEXTAREA"
);

const { slash } = useMagicKeys({
  passive: false,
  onEventFired(e) {
    if (
      e.key === "/" &&
      e.type === "keydown" &&
      !activeElement.value?.classList?.contains("tiptap") &&
      activeElement.value?.tagName !== "INPUT" &&
      activeElement.value?.tagName !== "TEXTAREA"
    )
      e.preventDefault();
  },
});

// Note: Type error if we don't have @vueuse/math.
whenever(logicAnd(slash, notUsingTextEditor), () => {
  setTimeout(() => {
    if (input.value) {
      input.value.focus();
    }
  }, 0);
  if (sidebar.collapsed == true && sidebar.collapsedSwitch == true) {
    sidebar.collapsed = false;
    sidebar.collapsedSwitch = false;
  }
});

const onFocus = () => {
  hotkeyIndicators.value.classList.add("hide");
  setTimeout(() => {
    isInputFocused.value = true;
    hotkeyIndicators.value.classList.add("hidden");
  }, 200);
};
const onFocusLost = () => {
  hotkeyIndicators.value.classList.remove("hidden");
  isInputFocused.value = false;
  setTimeout(() => {
    hotkeyIndicators.value.classList.remove("hide");
  }, 200);
};

const emit = defineEmits(["on-search-toggle", "update:modelValue"]);
const handleChange = (event: Event) => {
  const target = event.target as HTMLInputElement;
  emit("update:modelValue", target.value);
};
</script>

<style>
.search-enter-active {
  transition: opacity 0.25s ease;
  transition-delay: 0.125s;
}

.search-leave-active {
  transition: opacity 0.25s ease;
}

.search-enter-from,
.search-leave-to {
  opacity: 0;
}

.search-enter-from {
  transition-delay: 0.25s;
}

.shortcuts-enter-active {
  transition: opacity 0.25s ease;
  transition-delay: 0.375s;
}

.shortcuts-leave-active {
  transition: opacity 0.125s ease;
}

.shortcuts-enter-from,
.shortcuts-leave-to {
  opacity: 0;
}

.hide {
  opacity: 0;
}
</style>
