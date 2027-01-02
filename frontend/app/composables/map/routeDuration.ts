// SPDX-License-Identifier: AGPL-3.0-or-later
export const getRouteDuration = (
  routes: readonly unknown[] | undefined,
  routeIndex = 0
): number | undefined => {
  if (!routes || !Number.isInteger(routeIndex) || routeIndex < 0) {
    return undefined;
  }

  const route = routes[routeIndex];
  if (!route || typeof route !== "object" || !("duration" in route)) {
    return undefined;
  }

  const { duration } = route as { duration: unknown };
  return typeof duration === "number" &&
    Number.isFinite(duration) &&
    duration >= 0
    ? duration
    : undefined;
};

export const formatRouteDuration = (
  durationSeconds: number | undefined,
  locale: string
): string | undefined => {
  if (
    durationSeconds === undefined ||
    !Number.isFinite(durationSeconds) ||
    durationSeconds < 0
  ) {
    return undefined;
  }

  const minutes =
    durationSeconds === 0 ? 0 : Math.max(1, Math.round(durationSeconds / 60));
  return new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
    style: "unit",
    unit: "minute",
    unitDisplay: "short",
  }).format(minutes);
};
