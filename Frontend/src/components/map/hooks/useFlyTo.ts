"use client";

import * as React from "react";
import type maplibregl from "maplibre-gl";
import { ANIMATION, EASE_OUT } from "../lib/map-config";
import type { FlyToOptions } from "../types/map";

/**
 * Provides smooth camera animations for the MapLibre map.
 * Uses flyTo with custom easing for a premium feel.
 */
export function useFlyTo(mapRef: React.MutableRefObject<maplibregl.Map | null>) {
  const flyTo = React.useCallback(
    (options: FlyToOptions) => {
      const map = mapRef.current;
      if (!map) return;

      map.flyTo({
        center: [options.lng, options.lat],
        zoom: options.zoom ?? Math.max(map.getZoom(), 14),
        bearing: options.bearing ?? 0,
        pitch: options.pitch ?? 0,
        duration: options.duration ?? ANIMATION.flyTo,
        essential: true,
        curve: 1.42, // Natural zoom-out-and-in curve (MapLibre default is 1.42)
      });
    },
    [mapRef],
  );

  const easeTo = React.useCallback(
    (options: FlyToOptions) => {
      const map = mapRef.current;
      if (!map) return;

      map.easeTo({
        center: [options.lng, options.lat],
        zoom: options.zoom ?? map.getZoom(),
        duration: options.duration ?? ANIMATION.flyToFast,
        easing: EASE_OUT,
      });
    },
    [mapRef],
  );

  /** Fit bounds to show all markers with padding. */
  const fitBounds = React.useCallback(
    (bounds: [[number, number], [number, number]], padding = 80) => {
      const map = mapRef.current;
      if (!map) return;
      map.fitBounds(bounds, { padding, duration: ANIMATION.flyTo });
    },
    [mapRef],
  );

  return { flyTo, easeTo, fitBounds };
}
