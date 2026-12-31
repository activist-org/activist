// SPDX-License-Identifier: AGPL-3.0-or-later
export const useEventMutations = (options: OptionMutation = {}) => {
  const { error, handleError } = useAppError();
  const { invalidateEventCache, invalidateEventList } = useEventCache();

  const {
    mutate: create,
    mutateAsync: createAsync,
    isLoading: loading,
  } = useMutation({
    ...options.create,
    mutation: (eventData: CreateEventInput) => createEvent(eventData),
    onError(err) {
      handleError(err);
    },
    async onSuccess() {
      await invalidateEventList();
      options.create?.onSuccess?.();
    },
  });

  const { mutate: update, isLoading: loadingUpdateEvent } = useMutation({
    ...options.update,
    mutation: (vars: { eventId: string; data: UpdateEventDetailsInput }) =>
      updateEvent(vars.eventId, vars.data),
    onError(err) {
      handleError(err);
    },
    async onSuccess(_data, vars) {
      await invalidateEventCache(vars.eventId);
      await invalidateEventList();
      options.update?.onSuccess?.();
    },
  });

  const refreshEventList = async () => {
    // Invalidate and refetch event list data.
    // Invalidate the useAsyncData cache so next read will refetch.
    await invalidateEventList();
  };

  return {
    loading,
    loadingUpdateEvent,
    error,
    create,
    createAsync,
    update,
    refreshEventList,
  };
};
