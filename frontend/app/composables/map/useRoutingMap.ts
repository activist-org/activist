// SPDX-License-Identifier: AGPL-3.0-or-later
import type {
  Map,
  MapMouseEvent,
  Marker,
  LayerSpecification,
} from "maplibre-gl";

import MapLibreGlDirections from "@maplibre/maplibre-gl-directions";
import { Popup } from "maplibre-gl";
import { ref } from "vue";

import { formatRouteDuration, getRouteDuration } from "./routeDuration";

export const useRouting = () => {
  const { locale, t } = useI18n();

  const bikeDirectionsIcon = `/icons/map/bike_directions.png`;
  const walkDirectionsIcon = `/icons/map/walk_directions.png`;
  const directionsRef = ref<MapLibreGlDirections | null>(null);
  const mapRef = ref<Map | null>(null);
  const markerRef = ref<Marker | null>(null);
  const mapLayersRef = ref<LayerSpecification[]>([]);
  let routeDurationPopup: Popup | undefined;
  let routeSelectionHandler: ((event: MapMouseEvent) => void) | undefined;
  let routeDurationGeneration = 0;

  interface RouteProfileOption {
    FOOT: string;
    BIKE: string;
    DRIVING: string;
    CAR: string;
  }

  const routeProfileOptions: RouteProfileOption = {
    FOOT: "foot",
    BIKE: "bike",
    DRIVING: "driving",
    CAR: "car",
  };

  const routingAPI = "https://routing.openstreetmap.de/routed-";
  const routingAPIVersion = "/route/v1/";

  const routeProfileMap: RouteProfile[] = [
    {
      api: `${routingAPI}${routeProfileOptions.FOOT}${routingAPIVersion}`,
      profile: routeProfileOptions.FOOT,
    },
    {
      api: `${routingAPI}${routeProfileOptions.BIKE}${routingAPIVersion}`,
      profile: routeProfileOptions.BIKE,
    },
    {
      api: `${routingAPI}${routeProfileOptions.DRIVING}${routingAPIVersion}`,
      profile: routeProfileOptions.DRIVING,
    },
  ];

  const walkingRouteProfileControl = `
    <div
      title="${t("i18n.composables.use_routing_map.change_profile")}"
      id=${routeProfileOptions.FOOT}
      style="
      background-image: url(${walkDirectionsIcon});
      width: 1.875rem;
      height: 1.875rem;
      background-size: 1.875rem 1.875rem;
      border-radius: 0.3125rem;
      box-shadow: 0 0 1px 2px rgba(0, 0, 0, 0.15);
      cursor: pointer"
    ></div>`;

  const bikeRouteProfileControl = `
    <div
      title="${t("i18n.composables.use_routing_map.change_profile")}"
      id=${routeProfileOptions.BIKE}
      style="
      background-image: url(${bikeDirectionsIcon});
      width: 1.875rem;
      height: 1.875rem;
      background-size: 1.875rem 1.875rem;
      border-radius: 0.3125rem;
      box-shadow: 0 0 1px 2px rgba(0, 0, 0, 0.15);
      cursor: pointer"
    ></div>`;

  const currentProfile = ref(walkingRouteProfileControl);
  const selectedRoute = ref<RouteProfile | undefined>(
    routeProfileMap.find((item) => item.profile === routeProfileOptions.FOOT)
  );

  const setMapLayers = (newMapLayers: LayerSpecification[]) => {
    mapLayersRef.value = newMapLayers;
  };

  const setDirections = (newDirections: MapLibreGlDirections) => {
    directionsRef.value = newDirections;
  };

  const setMarker = (newMarker: Marker) => {
    markerRef.value = newMarker;
  };

  const setMap = (newMap: Map) => {
    mapRef.value = newMap;
  };

  const mapProfile = (profile: string) => {
    return routeProfileMap.find((item) => item.profile === profile);
  };

  const toggleLayerHandler = (map: Map) => {
    if (currentProfile.value === walkingRouteProfileControl) {
      map.setLayoutProperty("cycle-layer", "visibility", "visible");
    } else {
      map.setLayoutProperty("cycle-layer", "visibility", "none");
    }
  };

  const routeProfileHandler = () => {
    currentProfile.value =
      currentProfile.value === walkingRouteProfileControl
        ? bikeRouteProfileControl
        : walkingRouteProfileControl;
    return currentProfile.value;
  };

  const setSelectedRoute = () => {
    selectedRoute.value =
      currentProfile.value === walkingRouteProfileControl
        ? mapProfile(routeProfileOptions.FOOT)
        : mapProfile(routeProfileOptions.BIKE);
    return selectedRoute.value;
  };

  const resetRouteProfileControl = () => {
    const existing = document.getElementById("route-profile-control");
    if (existing) {
      existing.remove();
    }

    const map = mapRef.value as unknown as Map;
    if (!map) {
      return;
    }

    map.addControl(
      {
        onAdd: function () {
          const div = document.createElement("div");
          div.className = "maplibregl-ctrl maplibregl-ctrl-custom-image";
          div.id = "route-profile-control";
          div.innerHTML = currentProfile.value;

          const updateSelectedProfile = () => {
            toggleLayerHandler(map);

            const waypoints = directionsRef.value?.waypoints ?? [];
            if (directionsRef.value) {
              directionsRef.value.destroy();
            }

            div.innerHTML = routeProfileHandler();
            selectedRoute.value = setSelectedRoute() as RouteProfile;
            const mapLayers =
              mapLayersRef.value as unknown as LayerSpecification[];
            const newDirections = addDirectionsLayer(
              map,
              mapLayers,
              selectedRoute.value as RouteProfile
            );

            newDirections.interactive = true;
            if (waypoints.length > 0) {
              newDirections.setWaypoints(waypoints);
            }

            const marker = markerRef.value as unknown as Marker;
            if (!marker) {
              return;
            }

            marker.getElement().addEventListener("mouseenter", () => {
              newDirections.interactive = false;
            });
            marker.getElement().addEventListener("mouseleave", () => {
              newDirections.interactive = true;
            });
          };

          div.addEventListener("click", updateSelectedProfile);
          if (window.innerWidth < 768) {
            div.addEventListener("touchend", updateSelectedProfile);
          } else {
            document.addEventListener("keydown", (event) => {
              if (event.key === "p") {
                updateSelectedProfile();
              }
            });
          }

          return div;
        },
        onRemove: () => {},
      },
      "top-left"
    );
  };

  const resetDirectionsControl = () => {
    const map = mapRef.value;
    const directions = directionsRef.value;
    if (!map || !directions) {
      return;
    }

    const existing = document.getElementById("directions-control");
    if (existing) {
      existing.remove();
    }

    map.addControl(
      {
        onAdd: function () {
          const div = document.createElement("div");
          div.className = "maplibregl-ctrl";
          div.id = "directions-control";

          let label =
            directions.waypoints.length === 0
              ? t("i18n.composables.use_routing_map.click_for_directions")
              : t("i18n.composables.use_routing_map.clear_directions");

          const tooltip =
            directions.waypoints.length === 0
              ? t(
                  "i18n.composables.use_routing_map.click_for_directions_tooltip"
                )
              : t("i18n.composables.use_routing_map.clear_directions_tooltip");

          if (window.innerWidth >= 768 && directions.waypoints.length !== 0) {
            label += " [x]";
          }

          div.innerHTML = `<div title="${tooltip}" style="background-color: rgba(255,255,255,0.75); padding: 1px 5px; border-radius: 0.3125rem; box-shadow: 0 0 1px 2px rgba(0,0,0,0.15); color: rgba(0,0,0,0.8); cursor: pointer">${label}</div>`;

          div.addEventListener("click", () => {
            directions.clear();
            resetDirectionsControl();
          });
          if (window.innerWidth < 768) {
            div.addEventListener("touchend", () => {
              directions.clear();
              resetDirectionsControl();
            });
          } else {
            document.addEventListener("keydown", (event) => {
              if (event.key === "x") {
                directions.clear();
                resetDirectionsControl();
              }
            });
          }

          return div;
        },
        onRemove: () => {},
      },
      "top-left"
    );

    resetRouteProfileControl();
  };

  const addDirectionsLayer = (
    map: Map,
    layers: LayerSpecification[],
    selectedRoute: RouteProfile
  ) => {
    const generation = ++routeDurationGeneration;
    layers.push({
      id: "maplibre-gl-directions-route-line-direction-arrow",
      type: "symbol",
      source: "maplibre-gl-directions",
      layout: {
        "symbol-placement": "line-center",
        "icon-image": "route-direction-arrow",
        "icon-size": [
          "interpolate",
          ["exponential", 1.5],
          ["zoom"],
          12,
          0.85,
          18,
          1.4,
        ],
      },
      paint: { "icon-opacity": 1 },
      filter: ["==", ["get", "route"], "SELECTED"],
    });
    const directions = new MapLibreGlDirections(map, {
      ...selectedRoute,
      requestOptions: { alternatives: "true" },
      layers,
    });

    routeDurationPopup?.remove();
    routeDurationPopup = undefined;
    if (routeSelectionHandler) {
      map.off("click", routeSelectionHandler);
    }

    let routes: readonly unknown[] = [];
    let selectedRouteIndex = 0;
    const clearRouteDuration = () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      routeDurationPopup?.remove();
      routeDurationPopup = undefined;
    };
    const updateRouteDuration = () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      const duration = getRouteDuration(routes, selectedRouteIndex);
      const formattedDuration = formatRouteDuration(duration, locale.value);
      const destination = directions.waypoints.at(-1);
      if (formattedDuration === undefined || !destination) {
        clearRouteDuration();
        return;
      }

      const content = document.createElement("div");
      content.className =
        "rounded bg-layer-1 px-2 py-1 text-sm font-semibold text-base-text shadow-md";
      content.setAttribute("role", "status");
      content.textContent = formattedDuration;
      routeDurationPopup = new Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 16,
      })
        .setDOMContent(content)
        .setLngLat(destination)
        .addTo(map);
    };
    directions.on("fetchroutesstart", () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      routes = [];
      clearRouteDuration();
    });
    directions.on("fetchroutesend", (event) => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      routes = event.data.directions?.routes ?? [];
      selectedRouteIndex = 0;
      updateRouteDuration();
    });
    directions.on("addwaypoint", () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      if (directions.waypoints.length < 2) {
        clearRouteDuration();
      }
    });
    directions.on("removewaypoint", () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      if (directions.waypoints.length < 2) {
        clearRouteDuration();
      }
    });
    directions.on("setwaypoints", () => {
      if (generation !== routeDurationGeneration) {
        return;
      }
      if (directions.waypoints.length < 2) {
        clearRouteDuration();
      }
    });

    routeSelectionHandler = (event) => {
      const routeFeature = map
        .queryRenderedFeatures(event.point, {
          layers: [
            "maplibre-gl-directions-alt-routeline",
            "maplibre-gl-directions-routeline",
          ],
        })
        .find((feature) => feature.properties?.routeIndex !== undefined);
      const routeIndex = Number(routeFeature?.properties?.routeIndex);
      if (Number.isInteger(routeIndex) && routeIndex >= 0) {
        selectedRouteIndex = routeIndex;
        updateRouteDuration();
      }
    };
    map.on("click", routeSelectionHandler);

    setMapLayers(layers);
    setDirections(directions);
    return directions;
  };

  return {
    routeProfileHandler,
    setSelectedRoute,
    toggleLayerHandler,
    selectedRoute,
    currentProfile,
    walkingRouteProfileControl,
    bikeRouteProfileControl,
    resetDirectionsControl,
    mapProfile,
    routeProfileMap,
    resetRouteProfileControl,
    addDirectionsLayer,
    setDirections,
    setMarker,
    setMap,
    setMapLayers,
  };
};
