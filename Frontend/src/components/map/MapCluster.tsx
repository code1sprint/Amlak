"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import type { ClusterPoint } from "./hooks/useMapMarkers";

export interface MapClusterProps {
  point: ClusterPoint;
  onClick: (point: ClusterPoint) => void;
  map: React.MutableRefObject<maplibregl.Map | null>;
}

/**
 * Builds the imperative HTML element for a cluster marker.
 * A white circular badge with a bold count number.
 */
export function buildClusterElement(count: number): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "amlak-cluster-marker";
  el.textContent = String(count);
  return el;
}

/**
 * A cluster marker rendered via a custom HTML element on a MapLibre Marker.
 *
 * Clusters are neutral (white, bordered) — color coding is reserved for
 * individual property markers. Clicking a cluster expands it (flies to the
 * expansion zoom) via the parent-provided `onClick` handler.
 */
export const MapCluster = React.memo(function MapCluster({
  point,
  onClick,
  map,
}: MapClusterProps) {
  const markerRef = React.useRef<maplibregl.Marker | null>(null);
  const elementRef = React.useRef<HTMLDivElement | null>(null);
  const onClickRef = React.useRef(onClick);
  onClickRef.current = onClick;

  React.useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    const element = buildClusterElement(point.count ?? 0);
    elementRef.current = element;

    element.addEventListener("click", (e) => {
      e.stopPropagation();
      onClickRef.current(point);
    });

    const m = new maplibregl.Marker({ element, anchor: "center" })
      .setLngLat([point.lng, point.lat])
      .addTo(mapInstance);

    markerRef.current = m;

    return () => {
      m.remove();
      markerRef.current = null;
      elementRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update position
  React.useEffect(() => {
    const m = markerRef.current;
    if (m) m.setLngLat([point.lng, point.lat]);
  }, [point.lng, point.lat]);

  // Update count label
  React.useEffect(() => {
    const el = elementRef.current;
    if (el) el.textContent = String(point.count ?? 0);
  }, [point.count]);

  return null;
});

MapCluster.displayName = "MapCluster";

export default MapCluster;
