/**
 * AMLAK CRM — Live Location helpers (pure)
 */

export type LiveLocationStatus =
  | "LIVE"
  | "ONLINE"
  | "STALE"
  | "OFFLINE"
  | "DISABLED"
  | "PERMISSION_DENIED"
  | "CONNECTING"
  | string;

export const LIVE_LOCATION_STATUS_LABELS: Record<string, string> = {
  LIVE: "زنده",
  ONLINE: "آنلاین",
  STALE: "منقضی‌شده",
  OFFLINE: "آفلاین",
  DISABLED: "غیرفعال",
  PERMISSION_DENIED: "بدون مجوز",
  CONNECTING: "در حال اتصال",
};

/** Marker / badge hex colors aligned with the CRM semantic palette. */
export const LIVE_LOCATION_STATUS_COLORS: Record<string, string> = {
  LIVE: "#2F6B4F",
  ONLINE: "#2F6B4F",
  STALE: "#B07D32",
  OFFLINE: "#6E6366",
  DISABLED: "#8A7E81",
  PERMISSION_DENIED: "#9B2C3A",
  CONNECTING: "#3D5A80",
};

export const LIVE_LOCATION_STATUS_BADGE: Record<string, string> = {
  LIVE: "badge-success",
  ONLINE: "badge-success",
  STALE: "badge-warning",
  OFFLINE: "badge-neutral",
  DISABLED: "badge-neutral",
  PERMISSION_DENIED: "badge-destructive",
  CONNECTING: "badge-info",
};

export function liveLocationStatusLabel(status: string | null | undefined): string {
  if (!status) return "نامشخص";
  return LIVE_LOCATION_STATUS_LABELS[status] ?? status;
}

export function liveLocationStatusColor(status: string | null | undefined): string {
  if (!status) return LIVE_LOCATION_STATUS_COLORS.OFFLINE;
  return LIVE_LOCATION_STATUS_COLORS[status] ?? LIVE_LOCATION_STATUS_COLORS.OFFLINE;
}

export function liveLocationStatusBadge(status: string | null | undefined): string {
  if (!status) return "badge-neutral";
  return LIVE_LOCATION_STATUS_BADGE[status] ?? "badge-neutral";
}

export function isLiveStatus(status: string | null | undefined): boolean {
  return status === "LIVE" || status === "ONLINE";
}

/**
 * Build an authenticated WebSocket URL from NEXT_PUBLIC_API_URL (or override).
 * Switches http→ws / https→wss and appends `?token=`.
 */
export function buildLiveLocationWsUrl(
  token: string,
  wsPath = "/api/v1/live-location/ws",
  apiBase?: string,
): string {
  const base =
    (apiBase && apiBase.replace(/\/$/, "")) ||
    (typeof process !== "undefined"
      ? process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "")
      : undefined) ||
    (typeof window !== "undefined" ? window.location.origin : undefined) ||
    "http://localhost:8080";
  const path = wsPath.trim() || "/api/v1/live-location/ws";
  const absolute =
    path.startsWith("http://") || path.startsWith("https://")
      ? path
      : `${base}${path.startsWith("/") ? "" : "/"}${path}`;
  const url = new URL(absolute);
  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.searchParams.set("token", token);
  return url.toString();
}

/** True when the browser is a phone/tablet (for OS-settings guidance copy). */
export function isMobileOrTabletDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") {
    return false;
  }
  const ua = navigator.userAgent || "";
  if (/Android|iPhone|iPad|iPod|Mobile|Tablet/i.test(ua)) return true;
  return window.matchMedia("(max-width: 1024px) and (pointer: coarse)").matches;
}

/** True when Geolocation is allowed in this browsing context. */
export function isSecureGeoContext(): boolean {
  if (typeof window === "undefined") return false;
  const host = window.location.hostname;
  return (
    window.isSecureContext ||
    host === "localhost" ||
    host === "127.0.0.1" ||
    host === "[::1]"
  );
}

export type GeoRequestResult =
  | "granted"
  | "denied"
  | "unavailable"
  | "insecure"
  | "timeout";

type GeoPositionOptions = {
  enableHighAccuracy?: boolean;
  maximumAge?: number;
  timeout?: number;
};

/** Low-accuracy / network position — works on desktop without GPS. */
export const GEO_OPTIONS_FAST: PositionOptions = {
  enableHighAccuracy: false,
  maximumAge: 5 * 60_000,
  timeout: 30_000,
};

/** Optional GPS refinement after a coarse fix exists. */
export const GEO_OPTIONS_ACCURATE: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 30_000,
  timeout: 45_000,
};

/** Continuous watch — prefer network to avoid GPS timeout spam. */
export const GEO_OPTIONS_WATCH: PositionOptions = {
  enableHighAccuracy: false,
  maximumAge: 60_000,
  timeout: 60_000,
};

function getPositionOnce(
  options: GeoPositionOptions,
): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/**
 * Prefer a quick network/Wi‑Fi fix; fall back to high-accuracy GPS.
 * Desktop Chrome often times out with enableHighAccuracy:true when no GPS.
 */
export async function getCurrentPositionReliable(): Promise<GeolocationPosition> {
  try {
    return await getPositionOnce(GEO_OPTIONS_FAST);
  } catch (first) {
    const err = first as GeolocationPositionError;
    if (err?.code === err?.PERMISSION_DENIED) throw err;
    try {
      return await getPositionOnce(GEO_OPTIONS_ACCURATE);
    } catch (second) {
      throw second;
    }
  }
}

/**
 * Prompt / confirm browser geolocation before enabling live location.
 * Timeout is NOT treated as hard failure — caller may still enable tracking.
 */
export async function requestBrowserGeolocation(): Promise<GeoRequestResult> {
  if (typeof window === "undefined") return "unavailable";
  if (!isSecureGeoContext()) return "insecure";
  if (!("geolocation" in navigator)) return "unavailable";

  try {
    await getPositionOnce(GEO_OPTIONS_FAST);
    return "granted";
  } catch (e) {
    const err = e as GeolocationPositionError;
    if (err?.code === 1 /* PERMISSION_DENIED */) return "denied";
    try {
      await getPositionOnce({
        enableHighAccuracy: false,
        maximumAge: 10 * 60_000,
        timeout: 45_000,
      });
      return "granted";
    } catch (e2) {
      const err2 = e2 as GeolocationPositionError;
      if (err2?.code === 1) return "denied";
      if (err2?.code === 3 /* TIMEOUT */ || err?.code === 3) return "timeout";
      return "unavailable";
    }
  }
}

export function getInitials(name: string | null | undefined): string {
  return (name || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => p[0]!)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}
