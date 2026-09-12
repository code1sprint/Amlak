import type { PropertyStatus } from "@/types";

/** A single property marker displayed on the map. */
export interface MapMarkerData {
  id: string;
  lat: number;
  lng: number;
  /** Status color hex (emerald/amber/rose/blue/gray). */
  color: string;
  /** Property code, e.g. "P-011". */
  code?: string;
  /** Price label for the floating badge, e.g. "۶٫۸ میلیارد تومان". */
  priceLabel?: string;
  /** Full title for tooltip. */
  title?: string;
  /** Short meta line for hover tip, e.g. "آپارتمان · ۱۲۰ م² · ۳ خواب". */
  metaLabel?: string;
  /** Cover image URL for popup / side panel. */
  imageUrl?: string;
  /** Property status for legend filtering. */
  status?: PropertyStatus;
}

/** Extended marker data carried inside GeoJSON features. */
export interface MapFeatureProperties extends MapMarkerData {
  cluster: boolean;
  cluster_id?: number;
  point_count?: number;
  point_count_abbreviated?: number;
}

/** Camera target with optional zoom, bearing, pitch. */
export interface FlyToOptions {
  lng: number;
  lat: number;
  zoom?: number;
  bearing?: number;
  pitch?: number;
  /** Animation duration in ms. Defaults to 1500. */
  duration?: number;
}

/** Map theme variant. */
export type MapTheme = "light" | "dark";

/** Viewport bounds used for marker culling. */
export interface ViewportBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}
