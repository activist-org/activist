// SPDX-License-Identifier: AGPL-3.0-or-later
// Mutation composable for FAQ entries - uses direct service calls, not useAsyncData.

export function useEventFAQEntryMutations(
  eventId: MaybeRef<string>,
  options: OptionMutation = {}
) {
  const loading = ref(false);
  const { error } = useAppError();

  const currentEventId = computed(() => unref(eventId));
  const { invalidateEventCache, getKeyForEvent } = useEventCache();
  const queryCache = useQueryCache();

  // Update existing FAQ entry.
  const { mutate: createFAQ, isLoading: loadingCreateFAQ } = useCustomMutation(
    (faqData: Omit<FaqEntry, "id">) =>
      createEventFaq(currentEventId.value, faqData as FaqEntry),
    {
      cacheStrategy: "invalidate",
      async invalidate(data) {
        await invalidateEventCache(currentEventId.value);
        options.create?.onSuccess?.(data);
      },
    }
  );

  const { mutate: reorderFAQs, isLoading: loadingReorderFAQs } =
    useCustomMutation<FaqEntry[], unknown, CommunityEvent | undefined>(
      (orderedFaqs: FaqEntry[]) =>
        reorderEventFaqs(currentEventId.value, orderedFaqs),
      {
        cacheStrategy: "optimistic",
        async invalidate(data) {
          await invalidateEventCache(currentEventId.value);
          options.reorder?.onSuccess?.(data);
        },
        optimisticUpdate(orderedFaqs) {
          const key = getKeyForEvent(currentEventId.value);
          const previousEvent = queryCache.getQueryData<CommunityEvent>(key);
          if (previousEvent) {
            queryCache.setQueryData(key, {
              ...previousEvent,
              faqEntries: orderedFaqs,
            });
          }
          return previousEvent;
        },
        rollback(previousEvent) {
          if (previousEvent) {
            queryCache.setQueryData(
              getKeyForEvent(currentEventId.value),
              previousEvent
            );
          }
        },
      }
    );

  // Delete FAQ entry.
  const { mutate: deleteFAQ, isLoading: loadingDeleteFAQ } = useCustomMutation(
    (faqId: string) => deleteEventFaq(faqId),
    {
      cacheStrategy: "invalidate",
      async invalidate(data) {
        await invalidateEventCache(currentEventId.value);
        options.delete?.onSuccess?.(data);
      },
    }
  );

  // Update existing FAQ entry.
  const { mutate: updateFAQ, isLoading: loadingUpdateFAQ } = useCustomMutation(
    (faqData: FaqEntry) => updateEventFaq(currentEventId.value, faqData),
    {
      cacheStrategy: "invalidate",
      async invalidate(data) {
        await invalidateEventCache(currentEventId.value);
        options.update?.onSuccess?.(data);
      },
    }
  );

  watch(
    [loadingCreateFAQ, loadingUpdateFAQ, loadingDeleteFAQ, loadingReorderFAQs],
    ([create, update, del, reorder]) => {
      loading.value = create || update || del || reorder;
    }
  );

  return {
    loading: readonly(loading),
    error: readonly(error),
    createFAQ,
    updateFAQ,
    reorderFAQs,
    deleteFAQ,
  };
}
