<!-- SPDX-License-Identifier: AGPL-3.0-or-later -->
<!-- Here is a link to command palette resources: https://www.commandpalette.org/ -->
<template>
  <ModalBase
    @closeModal="closeCommandPalette"
    hideButton
    :modalName="modalName"
  >
    <!-- MARK: Main element -->
    <div>
      <Combobox
        v-model="selectedCommand"
        as="div"
        by="id"
        class="flex flex-col"
      >
        <div
          class="my-2.5 flex select-none items-center justify-between rounded-md bg-layer-2 px-2 py-1 text-left text-distinct-text transition duration-200 elem-shadow-sm focus-inside"
        >
          <Icon
            class="my-1 ml-1 size-4 shrink-0"
            :name="IconMap.SEARCH"
            size="1em"
          />
          <!-- MARK: Search text input. -->
          <ComboboxInput
            ref="paletteInput"
            @change="searchTerm = $event.target.value"
            @keydown.escape="handleEscape"
            class="ml-1 h-5 w-full bg-transparent pl-1 focus:outline-none focus:ring-0"
            :displayValue="() => searchTerm"
            :placeholder="t('i18n._global.search')"
          />
          <!-- prettier-ignore -->
          <p class="rounded border p-0.5 text-sm text-distinct-text">
            Esc
          </p>
        </div>
        <!-- MARK: Search results output. -->
        <ComboboxOptions
          v-if="filteredCommands.length > 0"
          class="max-h-80 overflow-y-auto pt-2"
          static
        >
          <!-- MARK: Individual search result/s. -->
          <template
            v-for="group in commandGroups"
            :key="group.category || 'ungrouped'"
          >
            <li
              v-if="group.category"
              class="not-first:pt-4 pb-1 text-lg font-bold capitalize"
              role="presentation"
            >
              {{ group.category }}
            </li>
            <ComboboxOption
              v-for="command in group.visibleItems"
              :key="command.id"
              v-slot="{ active }"
              :value="command"
            >
              <div
                :class="[
                  'group relative flex cursor-pointer items-center space-x-2 rounded-md p-2',
                  active ? 'bg-highlight' : '',
                ]"
              >
                <Icon
                  :alt="t(`${command.displayName}`)"
                  :name="IconMap[command.iconName as keyof typeof IconMap]"
                  size="1em"
                />
                <div class="relative flex grow justify-between pl-1">
                  {{ t(`${command.displayName}`) }}
                  <span
                    class="link-text invisible w-16"
                    :class="{ visible: active }"
                  >
                    {{ t("i18n._global.jump_to") }}
                  </span>
                </div>
              </div>
            </ComboboxOption>
            <ComboboxOption
              v-if="group.shouldHaveExpand || group.shouldHaveCollapse"
              v-slot="{ active }"
              :value="group.toggleExpand"
            >
              <div
                :class="[
                  'group relative flex cursor-pointer items-center space-x-2 rounded-md p-2 text-sm text-gray-400',
                  active ? 'bg-highlight' : '',
                ]"
              >
                {{
                  expandedTopics.has(group.category)
                    ? "Show less"
                    : "Show " +
                      group.hiddenItems +
                      " more result" +
                      (group.hiddenItems > 1 ? "s" : "")
                }}
              </div>
            </ComboboxOption>
          </template>
        </ComboboxOptions>
        <div v-else-if="searchTerm.length > 0 && filteredCommands.length == 0">
          No results for: {{ searchTerm }}
        </div>
      </Combobox>
    </div>
  </ModalBase>
</template>

<script setup lang="ts">
import {
  Combobox,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/vue";
import { useRouter } from "vue-router";

const props = defineProps<{
  paletteData: Command[];
}>();

const { t } = useI18n();

interface Command {
  id: number | string;
  category?: string;
  path?: string;
  iconName: string;
  displayName: string;
  action?: { type: string; target: string };
}

const modalName = "ModalCommandPalette";

const paletteInput = ref<typeof ComboboxInput | null>(null);
const searchTerm = ref("");
const selectedCommand = ref<Command | null>(null);
const maxExpandedItems = 3;
const expandedTopics = ref(new Set<string>());
const filteredCommands = computed(() => {
  const search = searchTerm.value.toLowerCase();
  if (search) {
    return props.paletteData.filter((cmd) =>
      cmd.displayName.toLowerCase().includes(search)
    );
  }
  return props.paletteData;
});

// Because we should reset the expansions if something new is typed
watch(searchTerm, (val) => {
  if (val !== "") {
    expandedTopics.value = new Set<string>();
  }
});

const groupCanExpand = function (category: string) {
  return category !== "" && !expandedTopics.value.has(category);
};

const groupVisibleItems = function (category: string, items: Command[]) {
  if (!groupCanExpand(category)) {
    return items;
  }
  return items.slice(0, maxExpandedItems);
};

const commandGroups = computed(() => {
  const groups = new Map<string, Command[]>();
  for (const cmd of filteredCommands.value) {
    let category = cmd.category ?? "";
    category = category !== "" ? t(category) : category;
    if (!groups.has(category)) {
      groups.set(category, [cmd]);
    } else {
      groups.get(category)!.push(cmd);
    }
  }

  const cGroups = [...groups].map(([category, items]) => {
    const visibleItems = groupVisibleItems(category, items);
    const hiddenItems = items.length - visibleItems.length;
    return {
      category,
      visibleItems,
      hiddenItems,
      shouldHaveExpand: hiddenItems > 0,
      shouldHaveCollapse:
        hiddenItems == 0 && expandedTopics.value.has(category),
      toggleExpand: {
        id: `expand-${category}`,
        action: { type: "toggleExpandGroup", target: category },
      },
    };
  });
  return cGroups;
});

const router = useRouter();

const modals = useModals();
const handleEscape = () => {
  if (searchTerm.value) {
    searchTerm.value = "";
  } else {
    modals.closeModal(modalName);
    closeCommandPalette();
  }
};

const closeCommandPalette = () => {
  // Watch for closeModal emit and do cleanup when it happens.
  searchTerm.value = "";
};

watch(selectedCommand, (val) => {
  if (val?.action && val?.action.type == "toggleExpandGroup") {
    if (!expandedTopics.value.has(val.action.target)) {
      expandedTopics.value.add(val.action.target);
      return;
    } else {
      expandedTopics.value.delete(val.action.target);
      return;
    }
  } else if (val?.action && val?.action.type == "openModal") {
    modals.openModal(val.action.target);
  } else if (val?.path) {
    router.push(`/${val.path}`);
  }
});

onMounted(() => {
  nextTick(() => {
    paletteInput.value?.$el.focus();
  });
});
</script>

<style scoped>
.link-text.visible {
  visibility: visible !important;
}

.link-text.invisible {
  visibility: hidden;
}
</style>
