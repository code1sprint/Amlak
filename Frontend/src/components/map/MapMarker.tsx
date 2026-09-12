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
 *     .amlak-marker__price          (always visible)
 *     .amlak-marker__tip            (hover details)
 *     .amlak-marker__dot
 *       .amlak-marker__ring
 *       .amlak-marker__circle
 *         .amlak-marker__center
 */
export function buildMarkerElement(marker: MapMarkerData): HTMLDivElement {
  const root = document.createElement("div");
  root.className = "amlak-marker";
  root.style.setProperty("--marker-color", marker.color || "#6E6366");
  root.setAttribute("role", "button");
  root.setAttribute(
    "aria-label",
    [marker.title, marker.priceLabel].filter(Boolean).join(" — ") || "ملک",
  );

  // --- Always-visible price pill ---
  const price = document.createElement("div");
  price.className = "amlak-marker__price";
  price.textContent = marker.priceLabel || marker.code || "";
  root.appendChild(price);

  // --- Hover tip with title + meta ---
  const tip = document.createElement("div");
  tip.className = "amlak-marker__tip";

  const tipTitle = document.createElement("div");
  tipTitle.className = "amlak-marker__tip-title";
  tipTitle.textContent = marker.title || marker.code || "";
  tip.appendChild(tipTitle);

  if (marker.metaLabel) {
    const tipMeta = document.createElement("div");
    tipMeta.className = "amlak-marker__tip-meta";
    tipMeta.textContent = marker.metaLabel;
    tip.appendChild(tipMeta);
  }

  root.appendChild(tip);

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

  return root;
}

/** Refresh text nodes on an existing marker element when data changes. */
export function refreshMarkerElement(
  el: HTMLElement,
  marker: MapMarkerData,
): void {
  el.style.setProperty("--marker-color", marker.color || "#6E6366");

  const price = el.querySelector<HTMLElement>(".amlak-marker__price");
  if (price) price.textContent = marker.priceLabel || marker.code || "";

  const tipTitle = el.querySelector<HTMLElement>(".amlak-marker__tip-title");
  if (tipTitle) tipTitle.textContent = marker.title || marker.code || "";

  let tipMeta = el.querySelector<HTMLElement>(".amlak-marker__tip-meta");
  const tip = el.querySelector<HTMLElement>(".amlak-marker__tip");
  if (marker.metaLabel) {
    if (!tipMeta && tip) {
      tipMeta = document.createElement("div");
      tipMeta.className = "amlak-marker__tip-meta";
      tip.appendChild(tipMeta);
    }
    if (tipMeta) tipMeta.textContent = marker.metaLabel;
  } else if (tipMeta) {
    tipMeta.remove();
  }

  el.setAttribute(
    "aria-label",
    [marker.title, marker.priceLabel].filter(Boolean).join(" — ") || "ملک",
  );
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

  // Toggle selected state + refresh labels
  React.useEffect(() => {
    const el = elementRef.current;
    if (!el) return;
    el.classList.toggle("is-selected", selected);
    refreshMarkerElement(el, marker);
  }, [selected, marker]);

  return null;
});

MapMarker.displayName = "MapMarker";

export default MapMarker;
