// SPDX-License-Identifier: AGPL-3.0-or-later
export const useLoadingInfiniteScroll = (
  filters: Ref,
  pending: Ref<boolean>
) => {
  const loadingFetchMore = ref(false);
  const isFirstLoad = ref(true);
  const oldFilters = ref(filters);
  watch(
    filters,
    () => {
      // Reset loading more state when filters change.
      loadingFetchMore.value = false;
    },
    { immediate: true, deep: true }
  );

  const changeFetchMore = () => {
    loadingFetchMore.value = true;
  };

  watch(
    pending,
    (p) => {
      if (!p && isFirstLoad.value) {
        isFirstLoad.value = false;
      }
    },
    { immediate: true, deep: true }
  );

  const isLoading = computed(() => {
    if (isFirstLoad.value && pending.value) {
      return true;
    }
    if (
      pending.value &&
      loadingFetchMore.value &&
      filters.value !== oldFilters.value
    ) {
      oldFilters.value = filters.value;
      return true;
    }
    return false;
  });

  return {
    changeFetchMore,
    loadingFetchMore,
    isLoading,
  };
};
