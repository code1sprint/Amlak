"use client";

/**
 * AMLAK CRM — Map Location Picker
 * --------------------------------
 * A self-contained MapLibre GL map that lets the user choose a geographic
 * coordinate by clicking on the map or by dragging a pin. The selected
 * coordinate is reported via `onChange` in `{ lat, lng }` order.
 *
 * Used by the property form to avoid typing latitude/longitude by hand.
 *
 * Note: this component touches `window` (via MapLibre) and must be loaded
 * client-side only — consumers import it through `next/dynamic` with
 * `ssr: false` (see `location-step.tsx`).
 */

import * as React from "react";
import maplibregl from "maplibre-gl";
import { CrosshairIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { useMap } from "./hooks/useMap";
import { MapControls } from "./MapControls";
import { ANIMATION, DEFAULT_CENTER, DEFAULT_ZOOM } from "./lib/map-config";

export interface LatLng {
  lat: number;
  lng: number;
}

export interface LocationPickerProps {
  /** Currently selected coordinates (controlled). */
  value?: LatLng | null;
  /** Fired whenever the user picks or moves the location. */
  onChange: (coords: LatLng) => void;
  /** Optional initial center in MapLibre `[lng, lat]` order. Defaults to `value` or Ardabil. */
  center?: [number, number];
  /** Optional initial zoom level. */
  zoom?: number;
  className?: string;
}

/** SVG markup for the draggable pin (styled via `.amlak-location-pin` in globals.css). */
const PIN_SVG = `
  <svg width="34" height="44" viewBox="0 0 34 44" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M17 1C8.7 1 2 7.7 2 16c0 10.6 13.5 26.2 14.1 26.9.5.5 1.3.5 1.8 0C18.5 42.2 32 26.6 32 16 32 7.7 25.3 1 17 1z"
          fill="currentColor" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="17" cy="15.5" r="6"/>
  </svg>
`.trim();

/** Builds the imperative HTML element for the draggable pin. */
function buildPickerPin(): HTMLElement {
  const root = document.createElement("div");
  root.className = "amlak-location-pin";
  root.innerHTML = PIN_SVG;
  return root;
}

/**
 * Interactive map location picker.
 *
 * - Click anywhere on the map to drop/move the pin.
 * - Drag the pin to fine-tune the position.
 * - The pin reflects the controlled `value` and stays in sync if the parent
 *   updates it (e.g. from the manual coordinate inputs).
 */
export function LocationPicker({
  value,
  onChange,
  center,
  zoom,
  className,
}: LocationPickerProps) {
  // Initial center: prefer the current value, then the explicit prop, then Ardabil.
  const initialCenter: [number, number] = value
    ? [value.lng, value.lat]
    : center ?? DEFAULT_CENTER;

  // Keep the latest onChange in a ref so the marker effect can stay stable
  // (it only needs to re-run when `value` changes, not when `onChange` does).
  const onChangeRef = React.useRef(onChange);
  React.useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const { containerRef, map, ready } = useMap({
    center: initialCenter,
    zoom: zoom ?? DEFAULT_ZOOM,
    interactive: true,
    onMapClick: (coords) => {
      onChangeRef.current(coords);
    },
  });

  const markerRef = React.useRef<maplibregl.Marker | null>(null);

  // When the parent changes the preferred center (e.g. city selected) and there
  // is no pin yet, fly the camera there instead of staying on Ardabil.
  React.useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance || !ready) return;
    if (value) return;
    if (!center) return;
    mapInstance.flyTo({
      center,
      zoom: zoom ?? 12,
      duration: ANIMATION.flyToFast,
    });
  }, [center, ready, value, zoom, map]);

  // Create / move / remove the draggable pin based on `value`.
  React.useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance || !ready) return;

    // No value → ensure no pin is rendered.
    if (!value) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    const lngLat: [number, number] = [value.lng, value.lat];

    if (!markerRef.current) {
      const pin = buildPickerPin();
      const marker = new maplibregl.Marker({
        element: pin,
        draggable: true,
        anchor: "bottom",
      })
        .setLngLat(lngLat)
        .addTo(mapInstance);

      marker.on("dragend", () => {
        const ll = marker.getLngLat();
        onChangeRef.current({ lat: ll.lat, lng: ll.lng });
      });

      markerRef.current = marker;
    } else {
      markerRef.current.setLngLat(lngLat);
    }

    // Fly when the pin is far from the current view (e.g. place-search pick).
    const center = mapInstance.getCenter();
    const dist = Math.hypot(center.lng - value.lng, center.lat - value.lat);
    if (dist > 0.002) {
      mapInstance.flyTo({
        center: lngLat,
        zoom: Math.max(mapInstance.getZoom(), 16),
        duration: ANIMATION.flyToFast,
      });
    }
  }, [value, ready, map]);

  // Remove the pin when the component unmounts.
  React.useEffect(() => {
    return () => {
      markerRef.current?.remove();
      markerRef.current = null;
    };
  }, []);

  return (
    <div
      className={cn(
        "relative h-full w-full overflow-hidden rounded-lg bg-muted",
        className,
      )}
      role="application"
      aria-label="انتخاب موقعیت ملک روی نقشه"
    >
      {/*
       * MapLibre mounts its WebGL canvas here and forces
       * `.maplibregl-map { position: relative }` on the element. That stylesheet
       * is imported UNLAYERED (globals.css), so under Tailwind v4 it overrides
       * any layered `absolute`. Using `absolute inset-0` here therefore collapses
       * to a 0-height box and renders a blank map. Give it an *explicit* size via
       * `h-full w-full` instead — it fills the relative parent above, which owns
       * the real height (e.g. the `h-64` wrapper in the property form).
       */}
      <div ref={containerRef} className="h-full w-full cursor-crosshair" />
      {ready ? <MapControls map={map} /> : null}
      {/* Hint overlay (non-interactive) */}
      <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center px-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-background/90 px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm ring-1 ring-foreground/10">
          <CrosshairIcon className="size-3.5" />
          روی نقشه کلیک کنید یا نشانگر را بکشید
        </span>
      </div>
    </div>
  );
}

export default LocationPicker;
