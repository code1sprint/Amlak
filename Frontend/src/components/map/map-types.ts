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
  AVAILABLE: "#2F6B4F",
  RESERVED: "#B07D32",
  SOLD: "#9B2C3A",
  RENTED: "#3D5A80",
  ARCHIVED: "#6E6366",
};
