// SPDX-License-Identifier: AGPL-3.0-or-later
export function useEventSupportMutations(
  eventId: MaybeRef<string>,
  options: OptionMutation = {}
) {
  const event = computed(() => unref(eventId));
  const { invalidateEventCache, invalidateEventList, getKeyForEvent } =
    useEventCache();
  const { invalidateUserCache } = useUserCache();
  const { handleError } = useAppError();
  const queryCache = useQueryCache();
  const { mutate: createSupport, isLoading: loadingCreateSupport } =
    useMutation({
      ...options.create,
      mutation: async () => {
        if (!event.value) return null;
        return createEventUserSupport(event.value);
      },
      onMutate() {
        const key = getKeyForEvent(event.value);
        const previousEvent = queryCache.getQueryData<CommunityEvent>(key);
        if (previousEvent) {
          queryCache.setQueryData(key, {
            ...previousEvent,
            supporterCount: (previousEvent.supporterCount ?? 0) + 1,
            isSupportedByUser: true,
          });
        }
        return { previousEvent };
      },
      onError(err, _orderedFaqs, context) {
        if (context?.previousEvent) {
          queryCache.setQueryData(
            getKeyForEvent(event.value),
            context.previousEvent
          );
        }
        handleError(err);
      },
      async onSuccess() {
        await Promise.all([
          invalidateEventCache(event.value),
          invalidateEventList(),
          invalidateUserCache(),
        ]);
      },
    });
  const { mutate: deleteSupport, isLoading: loadingDeleteSupport } =
    useMutation({
      ...options.delete,
      mutation: async () => {
        if (!event.value) return null;
        return deleteEventUserSupport(event.value);
      },
      onMutate() {
        const key = getKeyForEvent(event.value);
        const previousEvent = queryCache.getQueryData<CommunityEvent>(key);
        if (previousEvent) {
          queryCache.setQueryData(key, {
            ...previousEvent,
            supporterCount:
              (previousEvent.supporterCount ?? 0)
                ? (previousEvent.supporterCount ?? 0) - 1
                : 0,
            isSupportedByUser: false,
          });
        }
        return { previousEvent };
      },
      onError(err, _orderedFaqs, context) {
        if (context?.previousEvent) {
          queryCache.setQueryData(
            getKeyForEvent(event.value),
            context.previousEvent
          );
        }
        handleError(err);
      },
      async onSuccess() {
        await Promise.all([
          invalidateEventCache(event.value),
          invalidateEventList(),
          invalidateUserCache(),
        ]);
      },
    });

  const loading = computed(() => loadingCreateSupport || loadingDeleteSupport);

  return {
    createSupport,
    deleteSupport,
    loading: readonly(loading),
  };
}
