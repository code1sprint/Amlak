import type { PropertyStatus } from "@/types";

/** Default map center — Ardabil. [lng, lat] for MapLibre. */
export const DEFAULT_CENTER: [number, number] = [48.2972, 38.2516];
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
 * Aligned with the AMLAK burgundy semantic palette (success / warning / error / info).
 */
export const STATUS_COLORS: Record<PropertyStatus | "INACTIVE", string> = {
  AVAILABLE: "#2F6B4F", // success
  RESERVED: "#B07D32", // warning
  SOLD: "#9B2C3A", // destructive (brand-adjacent)
  RENTED: "#3D5A80", // info
  ARCHIVED: "#6E6366", // warm slate
  DRAFT: "#7C6BB5", // draft / violet
  INACTIVE: "#8A7E81",
};

/** Status labels (English keys for internal use). */
export const STATUS_LABELS: Record<PropertyStatus | "INACTIVE", string> = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  RENTED: "Rented",
  ARCHIVED: "Archived",
  DRAFT: "Draft",
  INACTIVE: "Inactive",
};

/** Supercluster configuration. */
export const CLUSTER_CONFIG = {
  radius: 40,
  maxZoom: 16,
  minPoints: 2,
} as const;
