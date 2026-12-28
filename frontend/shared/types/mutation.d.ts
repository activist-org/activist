// SPDX-License-Identifier: AGPL-3.0-or-later
interface OptionCrudMutation {
  onSuccess?: (data?: unknown) => void | Promise<void>;
  onError?: () => void | Promise<void>;
  onSettled?: () => void | Promise<void>;
  onMutate?: (data?: unknown) => void | Promise<void>;
}

export interface OptionMutation {
  create?: OptionCrudMutation;
  update?: OptionCrudMutation;
  delete?: OptionCrudMutation;
  reorder?: OptionCrudMutation;
  [key: string]: OptionCrudMutation | undefined;
}

export type MutationCacheOptions<TVariables, TContext> =
  | {
      cacheStrategy: "invalidate";
      invalidate: (data?: unknown) => void | Promise<void>;
    }
  | {
      cacheStrategy: "optimistic";
      invalidate: (data?: unknown) => void | Promise<void>;
      optimisticUpdate: (variables: TVariables) => TContext | Promise<TContext>;
      rollback: (context: TContext) => void | Promise<void>;
    };

export type InvalidateCacheOptions<TVariables, TContext> = Extract<
  MutationCacheOptions<TVariables, TContext>,
  { cacheStrategy: "invalidate" }
>;

export type OptimisticCacheOptions<TVariables, TContext> = Extract<
  MutationCacheOptions<TVariables, TContext>,
  { cacheStrategy: "optimistic" }
>;

export type MutationHandlers<TVariables, TData, TContext> = {
  onMutate?: (
    variables: TVariables
  ) => Promise<{ rollbackContext: TContext } | undefined>;
  onSuccess?: (data: TData) => Promise<void>;
  onError: (
    error: Error,
    variables: TVariables,
    context: unknown
  ) => Promise<void>;
};

export type StrategyFactory<TVariables, TData, TContext> = (
  cacheOptions: MutationCacheOptions<TVariables, TContext>,
  handleError: (error: Error) => void
) => MutationHandlers<TVariables, TData, TContext>;
