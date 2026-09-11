import type { PropertyStatus } from "@/types";

/** Default map center — Tehran. [lng, lat] for MapLibre. */
export const DEFAULT_CENTER: [number, number] = [51.389, 35.6892];
export const DEFAULT_ZOOM = 11;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 19;

/** Animation timing constants (ms). */
export const ANIMATION = {
  flyTo: 1500,
  flyToFast: 800,
  markerEnter: 250,
  markerHover: 180,
  popup: 200,
  clusterExpand: 300,
} as const;

/** Easing function for camera animations — natural deceleration. */
export const EASE_OUT = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Status → color mapping for map markers.
 * Premium dashboard palette: soft, not saturated.
 */
export const STATUS_COLORS: Record<PropertyStatus | "INACTIVE", string> = {
  AVAILABLE: "#10b981", // emerald-500
  RESERVED: "#f59e0b", // amber-500
  SOLD: "#f43f5e", // rose-500
  RENTED: "#3b82f6", // blue-500
  ARCHIVED: "#64748b", // slate-500
  INACTIVE: "#94a3b8", // slate-400
};

/** Status labels (English keys for internal use). */
export const STATUS_LABELS: Record<PropertyStatus | "INACTIVE", string> = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  RENTED: "Rented",
  ARCHIVED: "Archived",
  INACTIVE: "Inactive",
};

/** Supercluster configuration. */
export const CLUSTER_CONFIG = {
  radius: 40,
  maxZoom: 16,
  minPoints: 2,
} as const;
