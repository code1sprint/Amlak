"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import { cn } from "@/lib/utils";
import { useMap } from "./hooks/useMap";
import { useMapMarkers, type ClusterPoint } from "./hooks/useMapMarkers";
import { useFlyTo } from "./hooks/useFlyTo";
import { buildMarkerElement, refreshMarkerElement } from "./MapMarker";
import { buildClusterElement } from "./MapCluster";
import { createPopupContent, type MapPopupContentProps } from "./MapPopup";
import { MapControls } from "./MapControls";
import { MapLegend } from "./MapLegend";
import type { MapMarkerData } from "./types/map";

/**
 * The center prop is `[lng, lat]` (MapLibre convention).
 *
 * ⚠️ BACKWARDS-COMPAT NOTE: the previous map component used `[lat, lng]`.
 * Phase 3 rewrites `map/page.tsx` to the `[lng, lat]` order. Consumers must
 * pass coordinates in MapLibre GL order.
 */
export interface MapProps {
  markers: MapMarkerData[];
  selectedId?: string | null;
  onMarkerClick?: (id: string) => void;
  /** `[lng, lat]` for MapLibre. */
  center?: [number, number];
  zoom?: number;
  className?: string;
  interactive?: boolean;
  /** Fired with `{ lat, lng }` when the map surface is clicked. */
  onMapClick?: (coords: { lat: number; lng: number }) => void;
  /** Enable clustering (default true). */
  clustering?: boolean;
  /** Show legend (default true). */
  showLegend?: boolean;
  /** Show controls (default true). */
  showControls?: boolean;
  /**
   * Show the MapLibre marker popup on click (default true).
   * Disable on small screens when a bottom sheet / side panel already shows details.
   */
  showPopup?: boolean;
  /** Legend status items. */
  legendItems?: { label: string; color: string }[];
  /**
   * Optional resolver that enriches the popup for a given marker id with data
   * not present on `MapMarkerData` (address, area, rooms) and action callbacks.
   */
  resolvePopup?: (
    id: string,
    data: MapMarkerData,
  ) => Partial<Pick<MapPopupContentProps, "address" | "area" | "rooms" | "imageUrl" | "onViewDetails" | "onNavigate" | "onCopyLocation">> | undefined;
}

/** Imperative API exposed to parents via a ref. */
export interface MapRef {
  flyToMarker: (id: string) => void;
  /** Fly the camera to an arbitrary lng/lat (e.g. place search). */
  flyToLocation: (lng: number, lat: number, zoom?: number) => void;
  /** Show a temporary place-search pin (cleared by clearPlacePin). */
  setPlacePin: (lng: number, lat: number) => void;
  clearPlacePin: () => void;
  getMap: () => maplibregl.Map | null;
}

interface MarkerEntry {
  marker: maplibregl.Marker;
  element: HTMLElement;
  isCluster: boolean;
  point: ClusterPoint;
}

/** Alias for the global Map<K,V> — avoids collision with the `Map` component. */
type MarkerRegistry = globalThis.Map<string, MarkerEntry>;

const DEFAULTS = {
  clustering: true,
  showLegend: true,
  showControls: true,
  showPopup: true,
} as const;

/**
 * The main map container. Built on MapLibre GL.
 *
 * Orchestrates: map init, marker clustering, marker/cluster reconciliation,
 * popups, selection, controls, and legend. Markers are managed imperatively
 * for tight control over popups and lifecycle.
 */
export const Map = React.forwardRef<MapRef, MapProps>(function Map(props, ref) {
  const {
    markers,
    selectedId = null,
    onMarkerClick,
    center,
    zoom,
    className,
    interactive = true,
    onMapClick,
    clustering = DEFAULTS.clustering,
    showLegend = DEFAULTS.showLegend,
    showControls = DEFAULTS.showControls,
    showPopup = DEFAULTS.showPopup,
    legendItems,
    resolvePopup,
  } = props;

  const { containerRef, map, ready } = useMap({ center, zoom, interactive, onMapClick });
  const { points, expandCluster } = useMapMarkers(map, markers, clustering, ready);
  const { flyTo, fitBounds } = useFlyTo(map);

  const markersRef = React.useRef<MarkerRegistry>(new globalThis.Map());
  const activePopupRef = React.useRef<{ popup: maplibregl.Popup; cleanup: () => void } | null>(null);
  const placePinRef = React.useRef<maplibregl.Marker | null>(null);
  /** Tracks the last set of marker IDs we fit to — so we re-fit when the
   *  visible marker set changes (e.g. city filter) but NOT on every render. */
  const fittedSignatureRef = React.useRef("");

  // --- Helpers ---------------------------------------------------------------

  const clearPlacePin = React.useCallback(() => {
    placePinRef.current?.remove();
    placePinRef.current = null;
  }, []);

  const setPlacePin = React.useCallback(
    (lng: number, lat: number) => {
      const mapInstance = map.current;
      if (!mapInstance) return;
      clearPlacePin();
      const el = document.createElement("div");
      el.className = "amlak-place-pin";
      el.setAttribute("aria-hidden", "true");
      el.innerHTML =
        '<span style="display:block;width:18px;height:18px;border-radius:9999px;background:#2563eb;border:3px solid #fff;box-shadow:0 1px 6px rgba(0,0,0,.35)"></span>';
      placePinRef.current = new maplibregl.Marker({ element: el, anchor: "center" })
        .setLngLat([lng, lat])
        .addTo(mapInstance);
    },
    [map, clearPlacePin],
  );
  const closeActivePopup = React.useCallback(() => {
    const active = activePopupRef.current;
    if (active) {
      active.popup.remove();
      active.cleanup();
      activePopupRef.current = null;
    }
  }, []);

  const openPopupFor = React.useCallback(
    (point: ClusterPoint) => {
      const mapInstance = map.current;
      const data = point.data;
      if (!mapInstance || !data || !showPopup) return;

      closeActivePopup();

      // Size the tooltip from the map pane, not the viewport — so a narrow
      // mobile/tablet map (or sidebar layout) never overflows its container.
      const mapWidth = mapInstance.getContainer().clientWidth;
      const edgePad = mapWidth < 420 ? 16 : 24;
      const maxPx = Math.max(200, Math.min(288, mapWidth - edgePad));
      const compact = mapWidth < 420;
      const offset = compact ? 36 : 48;

      const extra = resolvePopup?.(data.id, data);
      const handle = createPopupContent({
        code: data.code ?? data.id,
        title: data.title,
        priceLabel: data.priceLabel,
        status: data.status ?? ("AVAILABLE" as MapPopupContentProps["status"]),
        statusColor: data.color,
        imageUrl: extra?.imageUrl ?? data.imageUrl,
        address: extra?.address,
        area: extra?.area,
        rooms: extra?.rooms,
        onViewDetails: extra?.onViewDetails,
        onNavigate: extra?.onNavigate,
        onCopyLocation: extra?.onCopyLocation,
        compact,
      });

      const popup = new maplibregl.Popup({
        closeButton: false,
        className: cn("amlak-popup", compact && "amlak-popup--compact"),
        maxWidth: `${maxPx}px`,
        offset,
        anchor: "bottom",
      });
      popup.setDOMContent(handle.element);
      popup.setLngLat([point.lng, point.lat]);
      popup.addTo(mapInstance);
      popup.on("close", () => {
        if (activePopupRef.current?.popup === popup) {
          activePopupRef.current.cleanup();
          activePopupRef.current = null;
        }
      });

      activePopupRef.current = {
        popup,
        cleanup: () => handle.cleanup(),
      };
    },
    [map, closeActivePopup, resolvePopup, showPopup],
  );

  // Close any open popup when popups are disabled (e.g. switching to mobile layout).
  React.useEffect(() => {
    if (!showPopup) closeActivePopup();
  }, [showPopup, closeActivePopup]);

  const handleMarkerClick = React.useCallback(
    (id: string, point: ClusterPoint) => {
      onMarkerClick?.(id);
      flyTo({ lng: point.lng, lat: point.lat, duration: 600 });
      openPopupFor(point);
    },
    [onMarkerClick, flyTo, openPopupFor],
  );

  const handleClusterClick = React.useCallback(
    (point: ClusterPoint) => {
      closeActivePopup();
      expandCluster(point);
    },
    [closeActivePopup, expandCluster],
  );

  // --- Marker reconciliation -------------------------------------------------

  React.useEffect(() => {
    const mapInstance = map.current;
    if (!mapInstance || !ready) return;

    const registry = markersRef.current;
    const nextIds = new Set<string>();

    for (const point of points) {
      const id = String(point.id);
      nextIds.add(id);
      const existing = registry.get(id);

      if (existing) {
        // Update position
        existing.marker.setLngLat([point.lng, point.lat]);
        existing.point = point;
        if (point.isCluster) {
          existing.element.textContent = String(point.count ?? 0);
        } else if (point.data) {
          refreshMarkerElement(existing.element, point.data);
        }
        continue;
      }

      // Create new
      let element: HTMLElement;
      const entryPoint: ClusterPoint = point;
      if (point.isCluster) {
        element = buildClusterElement(point.count ?? 0);
        element.addEventListener("click", (e) => {
          e.stopPropagation();
          handleClusterClick(entryPoint);
        });
      } else {
        const data = point.data;
        element = data ? buildMarkerElement(data) : document.createElement("div");
        element.addEventListener("click", (e) => {
          e.stopPropagation();
          if (data) handleMarkerClick(data.id, entryPoint);
        });
      }

      const anchor: "bottom" | "center" = point.isCluster ? "center" : "bottom";
      const marker = new maplibregl.Marker({ element, anchor })
        .setLngLat([point.lng, point.lat])
        .addTo(mapInstance);

      registry.set(id, { marker, element, isCluster: point.isCluster, point });
    }

    // Remove stale markers
    for (const [id, entry] of registry) {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        registry.delete(id);
      }
    }
  }, [points, ready, map, handleMarkerClick, handleClusterClick]);

  // --- Selection sync --------------------------------------------------------

  React.useEffect(() => {
    const registry = markersRef.current;
    for (const [, entry] of registry) {
      if (entry.isCluster) continue;
      const isSelected = entry.point.data?.id === selectedId;
      entry.element.classList.toggle("is-selected", isSelected);
    }
  }, [selectedId, points]);

  // React to external selection changes (e.g. from sidebar): fly + open popup
  React.useEffect(() => {
    if (!ready || !selectedId) return;
    const registry = markersRef.current;
    for (const [, entry] of registry) {
      if (entry.isCluster) continue;
      if (entry.point.data?.id === selectedId) {
        flyTo({ lng: entry.point.lng, lat: entry.point.lat, duration: 900 });
        openPopupFor(entry.point);
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready]);

  // --- Auto-fit: re-fit bounds whenever the visible marker SET changes -------
  //  (e.g. city filter applied) but NOT when the user is just panning/zooming.

  React.useEffect(() => {
    if (!ready) return;

    // When an explicit center is given (e.g. mini-map), never auto-fit.
    if (center) return;

    // Empty marker set — nothing to fit.
    if (markers.length === 0) return;

    // Build a signature of the current marker IDs. If it matches the last
    // signature we fitted to, the set hasn't changed (maybe just data
    // refreshed) — skip re-fitting so we don't fight user navigation.
    const signature = markers.map((m) => m.id).sort().join(",");
    if (signature === fittedSignatureRef.current) return;
    fittedSignatureRef.current = signature;

    if (markers.length === 1) {
      flyTo({ lng: markers[0].lng, lat: markers[0].lat, duration: 1000 });
      return;
    }

    const lons = markers.map((m) => m.lng);
    const lats = markers.map((m) => m.lat);
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...lons), Math.min(...lats)],
      [Math.max(...lons), Math.max(...lats)],
    ];
    fitBounds(bounds, 90);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, markers, center]);

  // --- Cleanup on unmount ----------------------------------------------------

  React.useEffect(() => {
    const registry = markersRef.current;
    return () => {
      closeActivePopup();
      clearPlacePin();
      for (const [, entry] of registry) entry.marker.remove();
      registry.clear();
    };
  }, [closeActivePopup, clearPlacePin]);

  // --- Imperative handle -----------------------------------------------------

  React.useImperativeHandle(
    ref,
    () => ({
      flyToMarker: (id: string) => {
        const registry = markersRef.current;
        for (const [, entry] of registry) {
          if (entry.isCluster) continue;
          if (entry.point.data?.id === id) {
            flyTo({ lng: entry.point.lng, lat: entry.point.lat, duration: 900 });
            openPopupFor(entry.point);
            return;
          }
        }
      },
      flyToLocation: (lng: number, lat: number, zoom = 16) => {
        flyTo({ lng, lat, zoom, duration: 1000 });
      },
      setPlacePin,
      clearPlacePin,
      getMap: () => map.current,
    }),
    [map, flyTo, openPopupFor, setPlacePin, clearPlacePin],
  );

  return (
    <div
      ref={containerRef}
      className={cn("relative h-full w-full", className)}
      role="application"
      aria-label="نقشه املاک"
    >
      {ready && showControls ? <MapControls map={map} /> : null}
      {ready && showLegend && legendItems && legendItems.length > 0 ? (
        <MapLegend statuses={legendItems} />
      ) : null}
    </div>
  );
});

Map.displayName = "Map";

export default Map;

/* ==================== Backwards-compatibility re-exports ==================== */
export type { MapMarkerData as MapMarker } from "./types/map";
export { PROPERTY_STATUS_HEX } from "./map-types";
