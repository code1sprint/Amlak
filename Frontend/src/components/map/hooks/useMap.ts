"use client";

import * as React from "react";
import maplibregl from "maplibre-gl";
import { useTheme } from "next-themes";
import { DEFAULT_CENTER, DEFAULT_ZOOM, MIN_ZOOM, MAX_ZOOM } from "../lib/map-config";
import { getMapStyle } from "../lib/map-style";
import type { MapTheme } from "../types/map";

export interface UseMapOptions {
  center?: [number, number];
  zoom?: number;
  interactive?: boolean;
  /**
   * Fired when the map surface is clicked, carrying the geographic
   * coordinates of the click in `{ lat, lng }` order (NOT MapLibre's
   * `[lng, lat]`).
   */
  onMapClick?: (coords: { lat: number; lng: number }) => void;
}

export interface UseMapReturn {
  containerRef: React.RefObject<HTMLDivElement | null>;
  map: React.MutableRefObject<maplibregl.Map | null>;
  ready: boolean;
}

/**
 * Same-origin reverse proxy for CARTO basemap assets (see `app/api/map`).
 *
 * CARTO basemaps ARE CORS-enabled (`Access-Control-Allow-Origin: *`), so the
 * browser can normally fetch them directly. The proxy only exists as a
 * fallback for networks where the *browser* cannot reach
 * `*.basemaps.cartocdn.com` while the app server still can.
 */
const PROXY_ENDPOINT = "/api/map";

/** Matches `basemaps.cartocdn.com` and every subdomain (tiles-a…d, tiles…). */
const CARTO_HOST = /(^|\.)basemaps\.cartocdn\.com$/;

/**
 * Probes (once per page load) whether the browser can reach CARTO directly.
 *
 * The map's tiles come from `tiles-a/b/c/d.basemaps.cartocdn.com` — the same
 * CDN/origin/CORS policy as the style URL probed here — so a successful probe
 * means direct browser access works for every asset. The result is cached so
 * multiple maps on the same page share one probe.
 */
let directReachabilityProbe: Promise<boolean> | null = null;

function probeCartoDirectly(): Promise<boolean> {
  if (directReachabilityProbe) return directReachabilityProbe;
  directReachabilityProbe = (async () => {
    if (typeof window === "undefined") return false;
    const controller = new AbortController();
    // Bound wait — if the host is blocked the connection usually refuses
    // immediately; this guards against a hanging connection.
    const timer = setTimeout(() => controller.abort(), 4000);
    try {
      const res = await fetch(
        "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
        { signal: controller.signal, mode: "cors" },
      );
      return res.ok;
    } catch {
      return false;
    } finally {
      clearTimeout(timer);
    }
  })();
  return directReachabilityProbe;
}

/**
 * Builds a `transformRequest` that rewrites every CARTO URL to the same-origin
 * proxy. `transformRequest` is invoked on the main thread (MapLibre computes
 * the request params on the main thread and forwards them to the worker), so
 * `window` is available and we can emit an ABSOLUTE proxy URL — this is
 * required because MapLibre constructs requests with `new Request(url)` inside
 * the tile worker which has no document base URI for relative paths.
 */
function buildProxyTransformRequest(origin: string) {
  return (url: string): { url: string } => {
    try {
      const parsed = new URL(url);
      if (CARTO_HOST.test(parsed.hostname)) {
        return { url: `${origin}${PROXY_ENDPOINT}?u=${encodeURIComponent(url)}` };
      }
    } catch {
      // Not a URL (e.g. a `data:` URI) — leave untouched.
    }
    return { url };
  };
}

/**
 * Initializes a MapLibre GL map instance and manages its lifecycle.
 *
 * - Creates the map once, only after the container exists AND has a real size
 *   (the map mounts inside modals / dynamically-imported components whose
 *   layout can still be settling on first paint).
 * - Fetches tiles **directly** from the browser when CARTO is reachable
 *   (CORS-enabled, the standard path), and only falls back to the server
 *   proxy when the browser is network-blocked.
 * - Resizes on load and on container-size changes (dialogs, panels).
 * - Swaps style on theme change.
 * - Cleans up on unmount (no leaked WebGL context / map instances).
 */
export function useMap(options: UseMapOptions = {}): UseMapReturn {
  const { center = DEFAULT_CENTER, zoom = DEFAULT_ZOOM, interactive = true, onMapClick } = options;
  const containerRef = React.useRef<HTMLDivElement | null>(null);
  const mapRef = React.useRef<maplibregl.Map | null>(null);
  const [ready, setReady] = React.useState(false);
  const { resolvedTheme } = useTheme();

  // Store callback in ref to avoid re-init on change
  const clickRef = React.useRef(onMapClick);
  React.useEffect(() => {
    clickRef.current = onMapClick;
  }, [onMapClick]);

  // Capture the initial theme so the map is built with the correct style even
  // though the init effect has an empty dependency array.
  const initialThemeRef = React.useRef<MapTheme>(resolvedTheme === "dark" ? "dark" : "light");

  // Init map once (after confirming the container has a real size).
  React.useEffect(() => {
    if (mapRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;
    let resizeRaf = 0;
    const origin = typeof window !== "undefined" ? window.location.origin : "";

    const buildMap = async () => {
      if (disposed || mapRef.current) return;

      const styleSpec = getMapStyle(initialThemeRef.current);
      const styleUrl = typeof styleSpec === "string" ? styleSpec : undefined;

      // Choose the access path: direct (preferred) or server-proxy fallback.
      // Only proxy when the browser truly cannot reach CARTO — routing
      // everything through the server unconditionally makes the map depend on
      // the Node process's own network access, which is blank-map territory in
      // restricted networks (e.g. when only the browser has a VPN).
      let transformRequest:
        | ((url: string) => { url: string })
        | undefined;
      if (styleUrl && origin && !(await probeCartoDirectly())) {
        transformRequest = buildProxyTransformRequest(origin);
      }

      // Guard again after the async probe — StrictMode / unmount may have raced.
      if (disposed || mapRef.current) return;

      const map = new maplibregl.Map({
        container,
        style: styleSpec,
        center,
        zoom,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        interactive,
        attributionControl: { compact: true },
        cooperativeGestures: false,
        dragRotate: false,
        pitchWithRotate: false,
        transformRequest,
      });

      mapRef.current = map;

      map.on("load", () => {
        if (disposed) return;
        setReady(true);
        // Ensure the canvas is sized for the current container — covers the
        // case where the map mounts inside a container whose size was still
        // settling (a dialog/dynamic import that just opened).
        map.resize();
      });

      map.on("click", (e) => {
        clickRef.current?.({ lat: e.lngLat.lat, lng: e.lngLat.lng });
      });

      // Re-layout whenever the container's size changes. Without this, a map
      // mounted inside a dynamically-sized/resized container (dialogs, panels,
      // collapsibles) renders blank until the next interaction.
      resizeObserver = new ResizeObserver(() => {
        if (resizeRaf) cancelAnimationFrame(resizeRaf);
        resizeRaf = requestAnimationFrame(() => map.resize());
      });
      resizeObserver.observe(container);
    };

    void buildMap();

    return () => {
      disposed = true;
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Swap style on theme change
  React.useEffect(() => {
    const map = mapRef.current;
    if (!map || !ready) return;

    const theme: MapTheme = resolvedTheme === "dark" ? "dark" : "light";
    const newStyle = getMapStyle(theme);

    // Preserve data sources/layers when swapping styles
    if (typeof newStyle === "string") {
      map.setStyle(newStyle);
    }
  }, [resolvedTheme, ready]);

  return { containerRef, map: mapRef, ready };
}
