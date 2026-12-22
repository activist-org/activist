// SPDX-License-Identifier: AGPL-3.0-or-later
import { validate as isValidUUID } from "uuid";

export default defineNuxtRouteMiddleware((to) => {
  const { eventId } = to.params;

  if (typeof eventId !== "string" || !isValidUUID(eventId)) {
    throw createError({
      statusCode: 404,
      statusMessage: "Event not found",
    });
  }
});
