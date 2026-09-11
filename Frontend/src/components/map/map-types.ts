/**
 * Map types — backwards-compatible re-exports.
 * The canonical types now live in `./types/map`.
 */
export type {
  MapMarkerData as MapMarker,
  MapFeatureProperties,
  FlyToOptions,
  MapTheme,
} from "./types/map";

/**
 * Hex colour per property status (mirrors STATUS_COLORS in lib/map-config).
 * Kept here for backwards compatibility with existing consumers.
 */
export const PROPERTY_STATUS_HEX: Record<string, string> = {
  AVAILABLE: "#10b981",
  RESERVED: "#f59e0b",
  SOLD: "#f43f5e",
  RENTED: "#3b82f6",
  ARCHIVED: "#64748b",
};
