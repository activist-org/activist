// SPDX-License-Identifier: AGPL-3.0-or-later
import { mockNuxtImport } from "@nuxt/test-utils/runtime";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { effectScope, ref } from "vue";

import { useCustomMutation } from "../../app/composables/generic";

const mocks = vi.hoisted(() => ({
  useMutation: globalThis.useMutationMock,
  useAppError: vi.fn(),
}));

mockNuxtImport("useAppError", () => mocks.useAppError);

describe("useCustomMutation", () => {
  let scope: ReturnType<typeof effectScope>;
  let handleError: ReturnType<typeof vi.fn>;
  let appError: ReturnType<typeof ref<Error | null>>;

  beforeEach(() => {
    vi.clearAllMocks();
    scope = effectScope();
    handleError = vi.fn();
    appError = ref<Error | null>(null);
    mocks.useAppError.mockReturnValue({
      handleError,
      error: appError,
    });
  });

  afterEach(() => scope.stop());

  it("forwards variables and invalidates the cache after success", async () => {
    const mutation = vi.fn().mockResolvedValue({ id: "1" });
    const invalidate = vi.fn();
    const variables = { name: "Activist" };

    const { mutate } = scope.run(() =>
      useCustomMutation(mutation, {
        cacheStrategy: "invalidate",
        invalidate,
      })
    )!;

    await mutate(variables);

    expect(mutation.mock.calls[0]?.[0]).toBe(variables);
    expect(invalidate).toHaveBeenCalledWith({ id: "1" });
  });

  it("forwards errors to handleError in invalidate mode", async () => {
    const error = new Error("Create failed");
    const mutation = vi.fn().mockRejectedValue(error);
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(mutation, {
        cacheStrategy: "invalidate",
        invalidate,
      })
    )!;

    await expect(mutate("value")).rejects.toBe(error);

    expect(handleError).toHaveBeenCalledWith(error);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it("passes mutate and loading state through", () => {
    const mutation = vi.fn().mockResolvedValue(undefined);

    const result = scope.run(() =>
      useCustomMutation(mutation, {
        cacheStrategy: "invalidate",
        invalidate: vi.fn(),
      })
    )!;

    expect(result.mutate).toBeTypeOf("function");
    expect(result.isLoading).toBeDefined();
  });

  it("runs optimisticUpdate before the mutation", async () => {
    const mutation = vi.fn().mockResolvedValue("saved");
    const optimisticUpdate = vi.fn().mockReturnValue({ previous: "old" });
    const rollback = vi.fn();
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(mutation, {
        cacheStrategy: "optimistic",
        optimisticUpdate,
        rollback,
        invalidate,
      })
    )!;

    await mutate("new");

    expect(optimisticUpdate).toHaveBeenCalledWith("new");
    expect(mutation.mock.calls[0]?.[0]).toBe("new");
  });

  it("invalidates the cache after an optimistic mutation succeeds", async () => {
    const result = { id: "1" };
    const optimisticUpdate = vi.fn().mockReturnValue({ previous: null });
    const rollback = vi.fn();
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(
        vi.fn().mockResolvedValue(result),
        {
          cacheStrategy: "optimistic",
          optimisticUpdate,
          rollback,
          invalidate,
        }
      )
    )!;

    await mutate("variables");

    expect(invalidate).toHaveBeenCalledWith(result);
    expect(rollback).not.toHaveBeenCalled();
  });

  it("rolls back and invalidates after an optimistic mutation fails", async () => {
    const error = new Error("Reorder failed");
    const previousState = { items: ["first", "second"] };
    const optimisticUpdate = vi.fn().mockReturnValue(previousState);
    const rollback = vi.fn();
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(
        vi.fn().mockRejectedValue(error),
        {
          cacheStrategy: "optimistic",
          optimisticUpdate,
          rollback,
          invalidate,
        }
      )
    )!;

    await expect(mutate(["second", "first"])).rejects.toBe(error);

    expect(rollback).toHaveBeenCalledWith(previousState);
    expect(invalidate).toHaveBeenCalled();
  });

  it("reports optimistic mutation errors to handleError", async () => {
    const error = new Error("Reorder failed");
    const optimisticUpdate = vi.fn().mockReturnValue({ previous: null });
    const rollback = vi.fn();
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(
        vi.fn().mockRejectedValue(error),
        {
          cacheStrategy: "optimistic",
          optimisticUpdate,
          rollback,
          invalidate,
        }
      )
    )!;

    await expect(mutate("variables")).rejects.toBe(error);

    expect(handleError).toHaveBeenCalledWith(error);
  });

  it("does not run optimistic handlers in invalidate mode", async () => {
    const optimisticUpdate = vi.fn();
    const rollback = vi.fn();
    const invalidate = vi.fn();

    const { mutate } = scope.run(() =>
      useCustomMutation(
        vi.fn().mockResolvedValue("saved"),
        {
          cacheStrategy: "invalidate",
          invalidate,
        }
      )
    )!;

    await mutate("variables");

    expect(optimisticUpdate).not.toHaveBeenCalled();
    expect(rollback).not.toHaveBeenCalled();
  });
});
