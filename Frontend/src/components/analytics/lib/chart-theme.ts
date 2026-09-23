/**
 * AMLAK CRM — Chart Theme Constants
 * ----------------------------------
 * Shared design tokens for the chart layer: heights, animation timing,
 * axis widths, and curve/area tuning. Everything is centralized so charts
 * stay visually consistent and can be re-tuned in one place.
 */

/** Default height classes for charts. */
export const CHART_HEIGHTS = {
  xs: "h-[180px]",
  sm: "h-[220px]",
  md: "h-[280px]",
  lg: "h-[320px]",
  xl: "h-[380px]",
} as const;

/** One-time entrance animation duration (ms). */
export const ANIMATION_DURATION = 550;

/** Hover transition duration (ms). */
export const HOVER_DURATION = 160;

/**
 * Reserved Y-axis width (px).
 * Persian-locale formatted numbers are wider than Latin ones, so the default
 * 56px often clips; 60–72 keeps ticks and an optional "تعداد" title readable.
 */
export const DEFAULT_Y_AXIS_WIDTH = 64;
export const DEFAULT_Y_AXIS_WIDTH_COMPACT = 48;
/** Space reserved under the plot for category tick labels (horizontal bars use the Y axis instead). */
export const DEFAULT_X_AXIS_HEIGHT = 40;
export const ANGLED_X_AXIS_HEIGHT = 62;
export const AXIS_TICK_FILL = "var(--muted-foreground)";

/** Curve interpolation used for line & area series. */
export const MONOTONE_CURVE = "monotone" as const;

/** Area fill opacity range (8–12% per design spec). */
export const AREA_OPACITY = {
  min: 0.08,
  default: 0.1,
  active: 0.18,
} as const;

/** Bar corner radius. */
export const BAR_RADIUS = 6;

/** Donut geometry. */
export const DONUT = {
  innerRadius: "62%",
  outerRadius: "92%",
  paddingAngle: 2,
  cornerRadius: 4,
} as const;

/** Recharts animation easing (cubic, calm). */
export const EASE_OUT = "ease-out";
