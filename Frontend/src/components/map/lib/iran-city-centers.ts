/**
 * Map centers for Iranian cities / provinces.
 * Values are MapLibre `[lng, lat]`.
 *
 * City coordinates come from a bundled dataset covering most cities in
 * `iran-cities.json`. Unknown cities are geocoded via the API (Nominatim).
 */

import { DEFAULT_CENTER } from "@/components/map/lib/map-config";
import cityCoordinates from "@/components/map/lib/iran-city-coordinates.json";

type LngLat = [number, number];

const CITY_COORDS = cityCoordinates as unknown as Record<string, LngLat>;

/** Province capital centers (fallback only when the city itself is unknown). */
const PROVINCE_CENTERS: Record<string, LngLat> = {
  تهران: [51.389, 35.6892],
  البرز: [50.9915, 35.84],
  اصفهان: [51.6746, 32.6447],
  فارس: [52.5311, 29.5918],
  "خراسان رضوی": [59.6168, 36.2605],
  "آذربایجان شرقی": [46.2738, 38.0962],
  "آذربایجان غربی": [45.0761, 37.5527],
  خوزستان: [48.6691, 31.3183],
  مازندران: [52.3507, 36.5659],
  گیلان: [49.5832, 37.2808],
  کرمان: [57.0788, 30.2832],
  یزد: [54.3569, 31.8974],
  قم: [50.8805, 34.6416],
  همدان: [48.5146, 34.7983],
  کرمانشاه: [47.065, 34.3142],
  قزوین: [50.0041, 36.2797],
  مرکزی: [49.6892, 34.0917],
  گلستان: [54.4444, 36.8393],
  لرستان: [48.3538, 33.4878],
  هرمزگان: [56.2669, 27.1832],
  بوشهر: [50.8366, 28.9234],
  "سیستان و بلوچستان": [60.8629, 29.4963],
  کردستان: [46.9989, 35.3113],
  زنجان: [48.4846, 36.6736],
  اردبیل: [48.2972, 38.2516],
  سمنان: [53.3971, 35.5769],
  "چهارمحال و بختیاری": [50.8642, 32.3256],
  "کهگیلویه و بویراحمد": [51.6061, 30.668],
  ایلام: [46.4226, 33.6374],
  "خراسان شمالی": [57.3317, 37.4761],
  "خراسان جنوبی": [59.2211, 32.8649],
};

const memoryCache = new Map<string, LngLat>();

export function normalizePlaceName(name: string): string {
  return name
    .trim()
    .replace(/\u200c/g, "")
    .replace(/\s+/g, " ")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک");
}

function lookupRecord(
  map: Record<string, LngLat>,
  name: string,
): LngLat | null {
  const n = normalizePlaceName(name);
  if (!n) return null;
  if (map[n]) return map[n];
  const nospace = n.replace(/\s+/g, "");
  for (const [key, value] of Object.entries(map)) {
    const kn = normalizePlaceName(key);
    if (kn === n || kn.replace(/\s+/g, "") === nospace) return value;
  }
  return null;
}

/** Exact (or normalized) city center from the bundled dataset. */
export function lookupCityCenter(city?: string | null): LngLat | null {
  if (!city?.trim()) return null;
  const n = normalizePlaceName(city);
  return memoryCache.get(n) ?? lookupRecord(CITY_COORDS, n);
}

export function lookupProvinceCenter(province?: string | null): LngLat | null {
  if (!province?.trim()) return null;
  return lookupRecord(PROVINCE_CENTERS, province);
}

/**
 * Sync center: city coords if known, otherwise province, otherwise Ardabil.
 * Prefer `resolveMapCenterForLocation` when opening the map so unknown cities
 * are geocoded instead of falling back to the province capital.
 */
export function getMapCenterForLocation(
  city?: string | null,
  province?: string | null,
): LngLat {
  return (
    lookupCityCenter(city) ??
    lookupProvinceCenter(province) ??
    DEFAULT_CENTER
  );
}

/** City-specific initial zooms (MapLibre). Default city zoom is a bit tighter. */
const CITY_ZOOM: Record<string, number> = {
  // Whole urban core + nearby villages (matches property-picker reference framing)
  اردبیل: 12,
};

export function getMapZoomForLocation(city?: string | null): number {
  if (!city?.trim()) return 10;
  return CITY_ZOOM[normalizePlaceName(city)] ?? 13;
}

function cacheKey(city: string, province?: string | null): string {
  return `${normalizePlaceName(city)}|${normalizePlaceName(province ?? "")}`;
}

/**
 * Resolve a city center, geocoding via the API when the city is not in the
 * local dataset. Never returns a province capital when a city was requested
 * and geocoding succeeds.
 */
export async function resolveMapCenterForLocation(
  city?: string | null,
  province?: string | null,
  geocode?: (city: string, province?: string) => Promise<LngLat | null>,
): Promise<LngLat> {
  const known = lookupCityCenter(city);
  if (known) return known;

  if (city?.trim() && geocode) {
    const key = cacheKey(city, province);
    const cached = memoryCache.get(normalizePlaceName(city));
    if (cached) return cached;

    try {
      const geo = await geocode(city.trim(), province?.trim() || undefined);
      if (geo) {
        memoryCache.set(normalizePlaceName(city), geo);
        memoryCache.set(key, geo);
        return geo;
      }
    } catch {
      // fall through to province / default
    }
  }

  return lookupProvinceCenter(province) ?? DEFAULT_CENTER;
}
