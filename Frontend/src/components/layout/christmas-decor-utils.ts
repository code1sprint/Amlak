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
