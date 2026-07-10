import type { StyleSpecification } from "maplibre-gl";
import type { MapTheme } from "../types/map";

/**
 * Returns a MapLibre style specification for the given theme.
 * Uses CARTO vector basemaps — free, no API key required.
 *
 * - Light: Positron (clean, minimal, matches shadcn light theme)
 * - Dark: Dark Matter (matches shadcn dark theme)
 *
 * Style JSONs are fetched at runtime by MapLibre from these URLs.
 */
export function getMapStyle(theme: MapTheme): string | StyleSpecification {
  const styles = {
    light: "https://basemaps.cartocdn.com/gl/positron-gl-style/style.json",
    dark: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
  };
  return styles[theme];
}
