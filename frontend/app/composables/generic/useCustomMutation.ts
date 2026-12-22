// SPDX-License-Identifier: AGPL-3.0-or-later

function invalidateStrategy<TVariables, TData, TContext>(
  invalidate: (data?: unknown) => void | Promise<void>,
  handleError: (error: Error) => void
): MutationHandlers<TVariables, TData, TContext> {
  return {
    async onSuccess(data: TData) {
      await invalidate(data);
    },

    async onError(error: Error) {
      handleError(error);
    },
  };
}

function optimisticStrategy<TVariables, TData, TContext>({
  optimisticUpdate,
  rollback,
  invalidate,
  handleError,
}: {
  optimisticUpdate: (variables: TVariables) => TContext | Promise<TContext>;
  rollback: (context: TContext) => void | Promise<void>;
  invalidate: (data?: unknown) => void | Promise<void>;
  handleError: (error: Error) => void;
}): MutationHandlers<TVariables, TData, TContext> {
  return {
    async onMutate(variables: TVariables) {
      return {
        rollbackContext: await optimisticUpdate(variables),
      };
    },

    async onSuccess(data: TData) {
      await invalidate(data);
    },

    async onError(error: Error, _variables: TVariables, context: unknown) {
      handleError(error);
      const { rollbackContext } = context as {
        rollbackContext: TContext;
      };

      await rollback(rollbackContext);
      await invalidate();
    },
  };
}

export function useCustomMutation<TVariables, TData, TContext = undefined>(
  mutation: (variables: TVariables) => Promise<TData>,
  cacheOptions: MutationCacheOptions<TVariables, TContext>
) {
  const { handleError } = useAppError();

  const getOperationsByCacheStrategy: Record<
    MutationCacheOptions<TVariables, TContext>["cacheStrategy"],
    StrategyFactory<TVariables, TData, TContext>
  > = {
    invalidate: (options, onError) => {
      const invalidateOptions = options as InvalidateCacheOptions<
        TVariables,
        TContext
      >;

      return invalidateStrategy(invalidateOptions.invalidate, onError);
    },

    optimistic: (options, onError) => {
      const optimisticOptions = options as OptimisticCacheOptions<
        TVariables,
        TContext
      >;

      return optimisticStrategy({
        ...optimisticOptions,
        handleError: onError,
      });
    },
  };

  const operations = computed(() =>
    getOperationsByCacheStrategy[cacheOptions.cacheStrategy](
      cacheOptions,
      handleError
    )
  );

  return useMutation({
    mutation,
    ...operations.value,
  });
}
