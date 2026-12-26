// SPDX-License-Identifier: AGPL-3.0-or-later

export function useOrganizationSupportMutations(
  orgId: MaybeRef<string>,
  options: OptionMutation = {}
) {
  const organization = computed(() => unref(orgId));
  const {
    invalidateOrganizationCache,
    invalidateOrganizationList,
    getKeyForOrganization,
  } = useOrganizationCache();
  const { invalidateUserCache } = useUserCache();
  const { handleError } = useAppError();
  const queryCache = useQueryCache();
  const { mutate: createSupport, isLoading: loadingCreateSupport } =
    useMutation({
      ...options.create,
      mutation: async () => {
        if (!organization.value) return null;
        return createOrganizationUserSupport(organization.value);
      },
      onMutate() {
        const key = getKeyForOrganization(organization.value);
        const previousOrganization = queryCache.getQueryData<Organization>(key);
        if (previousOrganization) {
          previousOrganization.supporterCount =
            (previousOrganization.supporterCount ?? 0) + 1;
          previousOrganization.isSupportedByUser = true;

          queryCache.setQueryData(key, {
            ...previousOrganization,
          });
        }
        return { previousOrganization };
      },
      onError(err, _orderedFaqs, context) {
        if (context?.previousOrganization) {
          queryCache.setQueryData(
            getKeyForOrganization(organization.value),
            context.previousOrganization
          );
        }
        handleError(err);
      },
      async onSuccess() {
        await Promise.all([
          invalidateOrganizationCache(organization.value),
          invalidateOrganizationList(),
          invalidateUserCache(),
        ]);
      },
    });
  const { mutate: deleteSupport, isLoading: loadingDeleteSupport } =
    useMutation({
      ...options.delete,
      mutation: async () => {
        if (!organization.value) return null;
        return deleteOrganizationUserSupport(organization.value);
      },
      onMutate() {
        const key = getKeyForOrganization(organization.value);
        const previousOrganization = queryCache.getQueryData<Organization>(key);
        if (previousOrganization) {
          previousOrganization.supporterCount =
            (previousOrganization.supporterCount ?? 0) - 1;
          previousOrganization.isSupportedByUser = false;
          queryCache.setQueryData(key, {
            ...previousOrganization,
          });
        }
        return { previousOrganization };
      },
      onError(err, _orderedFaqs, context) {
        if (context?.previousOrganization) {
          queryCache.setQueryData(
            getKeyForOrganization(organization.value),
            context.previousOrganization
          );
        }
        handleError(err);
      },
      async onSuccess() {
        await Promise.all([
          invalidateOrganizationCache(organization.value),
          invalidateOrganizationList(),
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
