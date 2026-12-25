// SPDX-License-Identifier: AGPL-3.0-or-later
// Events service: plain exported functions (no composables, no state).
// Uses services/http.ts helpers and centralizes error handling + normalization.

// MARK: Map API Response to Type

export function mapEvent(res: EventResponse): EventResponse {
  return {
    id: res.id,
    name: res.name,
    tagline: res.tagline,
    createdBy: res.createdBy,
    iconUrl: res.iconUrl,
    type: res.type,
    locationType: res.locationType,
    onlineLocationLink: res.onlineLocationLink,
    physicalLocation: res.physicalLocation,
    socialLinks: res.socialLinks ?? [],
    resources: res.resources ?? [],
    faqEntries: res.faqEntries ?? [],
    times: res.times ?? [],
    creationDate: res.creationDate,
    orgs: res.orgs,
    texts: res.texts ?? [],
    topics: res.topics ?? [],
    supporterCount: res.supporterCount ?? 0,
    isSupportedByUser: res.isSupportedByUser ?? false,
  };
}

// MARK: Get by ID

export async function getEvent(id: string): Promise<EventResponse> {
  try {
    const res = await get<EventResponse>(`${eventBaseUrl}/events/${id}`, {
      withoutAuth: true,
    });
    return mapEvent(res);
  } catch (e) {
    throw errorHandler(e);
  }
}

// MARK: Calendar Export

export async function getEventCalendarFile(
  eventId: string
): Promise<EventCalendarFile> {
  try {
    const response = await getRaw<Blob>(`${eventBaseUrl}/event_calendar`, {
      query: { event_id: eventId },
      responseType: "blob",
      withoutAuth: true,
    });

    if (!response._data) {
      throw new Error("The calendar export response was empty.");
    }

    return {
      blob: response._data,
      contentDisposition: response.headers.get("Content-Disposition"),
    };
  } catch (e) {
    throw errorHandler(e);
  }
}

// MARK: List All

export async function listEvents(
  filters: EventFilters & Pagination = { page: 1, page_size: 10 }
): Promise<EventsPaginatedResponse> {
  try {
    const query = new URLSearchParams();
    // Handle topics specially: arrays become repeated params (?topics=A&topics=B).
    const { topics, ...rest } = filters;
    if (topics) {
      topics.forEach((t) => {
        if (!t) return;
        query.append("topics", String(t));
      });
    }

    // Add the remaining filters as single query params.
    Object.entries(rest).forEach(([key, value]) => {
      if (value === undefined || value === null) return;
      query.append(key, String(value));
    });
    const res = await get<EventsResponseBody>(
      `${eventBaseUrl}/events?${query.toString()}`,
      { withoutAuth: true }
    );
    return { data: res.results.map(mapEvent), isLastPage: !res.next };
  } catch (e: unknown) {
    throw errorHandler(e);
  }
}

// MARK: Create

export async function createEvent(
  data: CreateEventInput
): Promise<EventResponse> {
  try {
    const res = await post<EventResponse, typeof data>(
      `${eventBaseUrl}/events`,
      data,
      {
        headers: { "Content-Type": "application/json" },
      }
    );
    return mapEvent(res);
  } catch (e) {
    throw errorHandler(e);
  }
}

// MARK: Update

export async function updateEvent(
  eventId: string,
  data: UpdateEventDetailsInput
): Promise<EventResponse> {
  try {
    const res = await put<EventResponse, typeof data>(
      `${eventBaseUrl}/events/${eventId}`,
      data,
      {
        headers: { "Content-Type": "application/json" },
      }
    );
    return mapEvent(res);
  } catch (e) {
    throw errorHandler(e);
  }
}

// MARK: Delete

export async function deleteEvent(eventId: string): Promise<void> {
  try {
    await del(`${eventBaseUrl}/events/${eventId}`);
  } catch (e) {
    throw errorHandler(e);
  }
}
