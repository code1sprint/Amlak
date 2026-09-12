"use client";

import * as React from "react";
import Supercluster from "supercluster";
import type { MapMarkerData, MapFeatureProperties } from "../types/map";
import { CLUSTER_CONFIG } from "../lib/map-config";
import type maplibregl from "maplibre-gl";

/** A cluster or a single marker point. */
export type ClusterPoint = {
  id: number | string;
  isCluster: boolean;
  lng: number;
  lat: number;
  /** If cluster, the count of features. */
  count?: number;
  /** If marker, the original data. */
  data?: MapMarkerData;
  /** Cluster expansion zoom for click-to-expand. */
  expansionZoom?: number;
};

/**
 * Manages marker clustering and viewport-based culling.
 * - Indexes all markers with Supercluster on data change
 * - On map move/zoom, queries the viewport for visible points
 * - Returns the rendered set of clusters + individual markers
 *
 * `ready` must flip true after MapLibre has initialized; otherwise the first
 * update runs while `mapRef.current` is still null and never retries.
 */
export function useMapMarkers(
  mapRef: React.MutableRefObject<maplibregl.Map | null>,
  markers: MapMarkerData[],
  enabled: boolean = true,
  ready: boolean = false,
) {
  const [points, setPoints] = React.useState<ClusterPoint[]>([]);
  const indexRef = React.useRef<Supercluster<MapFeatureProperties, MapFeatureProperties> | null>(null);

  // Re-query visible points from the supercluster index. This is external-state
  // synchronization (MapLibre viewport -> React), so setState in this path is
  // intentional and correct.
  const updatePoints = React.useCallback(() => {
    const map = mapRef.current;
    const index = indexRef.current;
    if (!map) return;

    const zoom = Math.floor(map.getZoom());
    const bounds = map.getBounds();
    const bbox: [number, number, number, number] = [
      bounds.getWest(),
      bounds.getSouth(),
      bounds.getEast(),
      bounds.getNorth(),
    ];

    if (!enabled || !index) {
      setPoints(
        markers.map((m) => ({
          id: m.id,
          isCluster: false,
          lng: m.lng,
          lat: m.lat,
          data: m,
        })),
      );
      return;
    }

    const clusters = index.getClusters(bbox, zoom);
    setPoints(
      clusters.map((c) => {
        const geom = c.geometry;
        const [lng, lat] = geom.coordinates;
        const props = c.properties as MapFeatureProperties;

        if (props.cluster) {
          const clusterId = props.cluster_id ?? 0;
          return {
            id: `cluster-${clusterId}`,
            isCluster: true,
            lng,
            lat,
            count: props.point_count,
            expansionZoom: index.getClusterExpansionZoom(clusterId),
          };
        }

        return {
          id: props.id,
          isCluster: false,
          lng,
          lat,
          data: props,
        };
      }),
    );
  }, [mapRef, markers, enabled]);

  // Build the supercluster index when markers change, then render initial points.
  React.useEffect(() => {
    if (!ready) return;

    if (!enabled) {
      indexRef.current = null;
      updatePoints();
      return;
    }

    const geojson = markers.map((m) => ({
      type: "Feature" as const,
      geometry: { type: "Point" as const, coordinates: [m.lng, m.lat] },
      properties: { ...m, cluster: false } as MapFeatureProperties,
    }));

    const index = new Supercluster<MapFeatureProperties, MapFeatureProperties>({
      radius: CLUSTER_CONFIG.radius,
      maxZoom: CLUSTER_CONFIG.maxZoom,
      minPoints: CLUSTER_CONFIG.minPoints,
    });
    index.load(geojson);
    indexRef.current = index;

    updatePoints();
  }, [markers, enabled, updatePoints, ready]);

  // Listen for map movement to re-query visible points (reattach once map is ready).
  React.useEffect(() => {
    if (!ready) return;
    const map = mapRef.current;
    if (!map) return;

    const handler = () => updatePoints();
    map.on("moveend", handler);
    map.on("zoomend", handler);
    // Map may already be past the "load" event when this effect runs.
    updatePoints();

    return () => {
      map.off("moveend", handler);
      map.off("zoomend", handler);
    };
  }, [mapRef, updatePoints, ready]);

  /** Expand a cluster by flying to its expansion zoom level. */
  const expandCluster = React.useCallback(
    (point: ClusterPoint) => {
      const map = mapRef.current;
      if (!map || !point.isCluster || point.expansionZoom === undefined) return;

      map.flyTo({
        center: [point.lng, point.lat],
        zoom: point.expansionZoom,
        duration: 400,
        essential: true,
      });
    },
    [mapRef],
  );

  return { points, expandCluster };
}
