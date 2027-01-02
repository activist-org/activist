// SPDX-License-Identifier: AGPL-3.0-or-later
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useClusterMap } from "../../../app/composables/map/useClusterMap";

const { mockAddDirectionsLayer, mockSetSelectedRoute } = vi.hoisted(() => ({
  mockAddDirectionsLayer: vi.fn(),
  mockSetSelectedRoute: vi.fn(),
}));

vi.mock("../../../app/composables/map/usePointerMap", () => ({
  usePointerMap: () => ({ createPointerMarker: vi.fn() }),
}));

vi.mock("../../../app/composables/map/useRoutingMap", () => ({
  useRouting: () => ({
    addDirectionsLayer: mockAddDirectionsLayer,
    setSelectedRoute: mockSetSelectedRoute,
    resetDirectionsControl: vi.fn(),
    setDirections: vi.fn(),
    setMap: vi.fn(),
    setMarker: vi.fn(),
  }),
}));

vi.mock("@maplibre/maplibre-gl-directions", () => ({
  layersFactory: vi.fn(),
}));

describe("useClusterMap", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("updates markers on zoom and removes its listeners with the map", () => {
    const listeners = new Map<string, (...args: never[]) => void>();
    const onceListeners = new Map<string, (...args: never[]) => void>();
    let zoom = 1;
    const map = {
      on: vi.fn((event: string, callback: (...args: never[]) => void) => {
        listeners.set(event, callback);
      }),
      once: vi.fn((event: string, callback: (...args: never[]) => void) => {
        onceListeners.set(event, callback);
      }),
      off: vi.fn(),
      getSource: vi.fn(),
      getLayer: vi.fn(),
      addSource: vi.fn(),
      addLayer: vi.fn(),
      querySourceFeatures: vi.fn(() => []),
      jumpTo: vi.fn(),
      getZoom: vi.fn(() => zoom),
      setLayoutProperty: vi.fn(),
    };

    useClusterMap().createMapForClusterTypeMap(
      map as never,
      [],
      false,
      { cluster: {} } as never,
      vi.fn(),
      vi.fn()
    );
    onceListeners.get("load")?.();

    expect(map.on).toHaveBeenCalledWith("zoom", expect.any(Function));
    expect(map.on).not.toHaveBeenCalledWith("zoomend", expect.any(Function));
    expect(map.on).toHaveBeenCalledWith("moveend", expect.any(Function));
    const zoomListener = listeners.get("zoom");
    zoomListener?.();
    const updatesBeforeThreshold = map.querySourceFeatures.mock.calls.length;
    zoom = 8;
    zoomListener?.();

    expect(map.querySourceFeatures).toHaveBeenCalledTimes(
      updatesBeforeThreshold + 1
    );
    expect(map.setLayoutProperty).toHaveBeenCalledWith(
      "clusters",
      "visibility",
      "none"
    );

    listeners.get("remove")?.();

    expect(map.off).toHaveBeenCalledWith("zoom", expect.any(Function));
    expect(map.off).toHaveBeenCalledWith("moveend", expect.any(Function));
    expect(map.off).toHaveBeenCalledWith("click", expect.any(Function));
    expect(map.off).toHaveBeenCalledWith("remove", listeners.get("remove"));
    expect(map.off).toHaveBeenCalledWith("load", onceListeners.get("load"));
  });
});
