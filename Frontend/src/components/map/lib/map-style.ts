import type { StyleSpecification } from "maplibre-gl";
import type { MapTheme } from "../types/map";

/**
 * Returns a MapLibre style specification for the given theme.
 * Uses OpenFreeMap vector basemaps — free, no API key, street labels included.
 *
 * - Light: Liberty (roads, place names, POIs)
 * - Dark: Dark (same schema, dark palette)
 *
 * Style JSONs are fetched at runtime by MapLibre from these URLs.
 */
export function getMapStyle(theme: MapTheme): string | StyleSpecification {
  const styles = {
    light: "https://tiles.openfreemap.org/styles/liberty",
    dark: "https://tiles.openfreemap.org/styles/dark",
  };
  return styles[theme];
}
