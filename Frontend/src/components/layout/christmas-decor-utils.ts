/**
 * Pure configuration and accessibility helpers for Christmas shell decorations.
 */

export type GarlandBulbTone = "crimson" | "gold" | "pine";

export interface GarlandBulbSpec {
  id: number;
  xPercent: number;
  yOffset: number;
  tone: GarlandBulbTone;
  delaySeconds: number;
}

const BULB_TONES: readonly GarlandBulbTone[] = ["crimson", "gold", "pine"];

/**
 * Explicit four-arch quadratic wire path inside viewBox(0..1000, 0..16) so every
 * arch drapes downward without SVG T-command reflection clipping.
 */
export const GARLAND_WIRE_PATH =
  "M 0 1 Q 125 10 250 2 Q 375 10 500 2 Q 625 10 750 2 Q 875 10 1000 1";

/**
 * Evenly spaced micro-bulbs along the TopNav upper edge with staggered twinkle delays.
 */
export const GARLAND_BULBS: readonly GarlandBulbSpec[] = Array.from(
  { length: 15 },
  (_, idx) => ({
    id: idx,
    xPercent: 4 + idx * 6.5,
    yOffset: idx % 2 === 0 ? 5.5 : 7.5,
    tone: BULB_TONES[idx % BULB_TONES.length]!,
    delaySeconds: Number(((idx % 5) * 0.45).toFixed(2)),
  }),
);

/**
 * Returns localized Persian ARIA metadata for the Christmas theme toggle button.
 */
export function getChristmasToggleA11y(isFestive: boolean): {
  label: string;
  ariaPressed: boolean;
} {
  return {
    label: isFestive ? "خاموش کردن تم کریسمسی" : "روشن کردن تم کریسمسی",
    ariaPressed: isFestive,
  };
}

export type SnowdriftDepth = "back" | "mid" | "front";

export interface SnowdriftLayerSpec {
  depth: SnowdriftDepth;
  path: string;
  crestPath?: string;
}

/**
 * Multi-layered snowbank silhouettes for the bottom edge of AppShell (viewBox 1440×64).
 */
export const SNOWDRIFT_LAYERS: readonly SnowdriftLayerSpec[] = [
  {
    depth: "back",
    path: "M 0 38 C 180 20, 340 44, 540 30 C 740 16, 920 42, 1140 26 C 1280 16, 1370 32, 1440 24 L 1440 64 L 0 64 Z",
  },
  {
    depth: "mid",
    path: "M 0 44 C 160 34, 300 50, 490 38 C 690 26, 860 50, 1080 36 C 1240 26, 1360 42, 1440 34 L 1440 64 L 0 64 Z",
  },
  {
    depth: "front",
    path: "M 0 50 C 140 42, 280 56, 460 46 C 650 36, 830 54, 1030 44 C 1210 36, 1350 50, 1440 42 L 1440 64 L 0 64 Z",
    crestPath:
      "M 0 50 C 140 42, 280 56, 460 46 C 650 36, 830 54, 1030 44 C 1210 36, 1350 50, 1440 42",
  },
];

/**
 * Compact two-layer snow ledge perched along the top border of MobileBottomNav (viewBox 900×16).
 */
export const MOBILE_NAV_SNOW_LAYERS: readonly SnowdriftLayerSpec[] = [
  {
    depth: "back",
    path: "M 0 11 C 95 4, 185 12, 290 6 C 400 1, 500 11, 615 5 C 720 1, 810 9, 900 4 L 900 16 L 0 16 Z",
  },
  {
    depth: "front",
    path: "M 0 13 C 100 7, 195 14, 310 9 C 425 5, 520 13, 640 8 C 745 4, 825 12, 900 8 L 900 16 L 0 16 Z",
    crestPath:
      "M 0 13 C 100 7, 195 14, 310 9 C 425 5, 520 13, 640 8 C 745 4, 825 12, 900 8",
  },
];


const PERSIAN_CHAR_RE = /[\u0600-\u06FF]/;

/**
 * Splits an agency name into a subtle leading label and a highlighted brand word
 * for the typographic Christmas sidebar header. Falls back to Persian "املاک پالیز"
 * when the configured agency name contains only Latin characters.
 */
export function splitFestiveBrandName(name: string): {
  prefix: string;
  highlight: string;
} {
  const raw = name.trim();
  const cleaned = raw && PERSIAN_CHAR_RE.test(raw) ? raw : "املاک پالیز";
  if (cleaned.startsWith("املاک ")) {
    const rest = cleaned.slice("املاک ".length).trim();
    if (rest) {
      return { prefix: "پنل املاک", highlight: rest };
    }
  }
  return { prefix: "پنل", highlight: cleaned };
}
