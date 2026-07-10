"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import type { MapMarkerData } from "./types/map";

export interface MapMarkerProps {
  marker: MapMarkerData;
  selected: boolean;
  onClick: (id: string) => void;
  map: React.MutableRefObject<maplibregl.Map | null>;
}

/**
 * Builds the imperative HTML element tree for a property marker.
 * Structure:
 *   .amlak-marker [--marker-color]
 *     .amlak-marker__dot
 *       .amlak-marker__ring
 *       .amlak-marker__circle
 *         .amlak-marker__center
 *     .amlak-marker__badge
 *       .amlak-marker__badge-text
 *       .amlak-marker__badge-arrow
 */
export function buildMarkerElement(marker: MapMarkerData): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "amlak-marker";
  root.style.setProperty("--marker-color", marker.color || "#64748b");

  // --- Dot state ---
  const dot = document.createElement("div");
  dot.className = "amlak-marker__dot";

  const ring = document.createElement("div");
  ring.className = "amlak-marker__ring";
  dot.appendChild(ring);

  const circle = document.createElement("div");
  circle.className = "amlak-marker__circle";

  const center = document.createElement("div");
  center.className = "amlak-marker__center";
  circle.appendChild(center);

  dot.appendChild(circle);
  root.appendChild(dot);

  // --- Floating badge (visible only when selected) ---
  const badge = document.createElement("div");
  badge.className = "amlak-marker__badge";

  const badgeText = document.createElement("span");
  badgeText.className = "amlak-marker__badge-text";
  badgeText.textContent = marker.priceLabel || marker.code || "";
  badge.appendChild(badgeText);

  const arrow = document.createElement("div");
  arrow.className = "amlak-marker__badge-arrow";
  badge.appendChild(arrow);

  root.appendChild(badge);

  return root;
}

/**
 * A single MapLibre Marker backed by a custom HTML element.
 *
 * The element is built imperatively (not via React portal) for performance —
 * maps can render hundreds of markers. Selection state is toggled by adding
 * the `is-selected` class rather than rebuilding the DOM.
 */
export const MapMarker = React.memo(function MapMarker({
  marker,
  selected,
  onClick,
  map,
}: MapMarkerProps) {
  const markerRef = React.useRef<maplibregl.Marker | null>(null);
  const elementRef = React.useRef<HTMLDivElement | null>(null);
  const onClickRef = React.useRef(onClick);
  onClickRef.current = onClick;

  // Create the marker instance once
  React.useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance) return;

    const element = buildMarkerElement(marker);
    elementRef.current = element;

    element.addEventListener("click", (e) => {
      e.stopPropagation();
      onClickRef.current(marker.id);
    });

    const m = new maplibregl.Marker({ element, anchor: "bottom" })
      .setLngLat([marker.lng, marker.lat])
      .addTo(mapInstance);

    markerRef.current = m;

    return () => {
      m.remove();
      markerRef.current = null;
      elementRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update position when coordinates change
  React.useEffect(() => {
    const m = markerRef.current;
    if (m) m.setLngLat([marker.lng, marker.lat]);
  }, [marker.lng, marker.lat]);

  // Toggle selected state + refresh badge text
  React.useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    el.classList.toggle("is-selected", selected);

    const badgeText = el.querySelector<HTMLElement>(".amlak-marker__badge-text");
    if (badgeText) {
      badgeText.textContent = marker.priceLabel || marker.code || "";
    }
  }, [selected, marker.priceLabel, marker.code]);

  // Update color when it changes
  React.useEffect(() => {
    const el = elementRef.current;
    if (el) el.style.setProperty("--marker-color", marker.color || "#64748b");
  }, [marker.color]);

  return null;
});

MapMarker.displayName = "MapMarker";

export default MapMarker;
