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
 * 56px often clips; 56–60 keeps labels clear of the plot area.
 */
export const DEFAULT_Y_AXIS_WIDTH = 52;
export const DEFAULT_Y_AXIS_WIDTH_COMPACT = 44;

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
