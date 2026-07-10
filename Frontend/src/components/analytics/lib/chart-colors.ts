/**
 * AMLAK CRM — Chart Color System
 * -------------------------------
 * Single source of truth for chart colors.
 *
 * Every chart resolves a semantic {@link ChartColor} token to a CSS variable
 * (`var(--chart-<color>)`) defined in `globals.css`. This keeps colors out of
 * JS, supports light/dark/high-contrast themes automatically, and lets the
 * design system evolve without touching chart components.
 */
import type { ChartConfig } from "@/components/ui/chart";
import type { ChartColor } from "@/components/analytics/types/analytics";
import { DEFAULT_SERIES_COLORS } from "@/components/analytics/types/analytics";

/**
 * Resolve a named color token to a CSS `var()` reference.
 * Works in both light and dark themes (the variable is theme-scoped in CSS).
 */
export function resolveColorVar(color: ChartColor): string {
  return `var(--chart-${color})`;
}

/**
 * Resolve a color token directly to a raw CSS color string for inline styles
 * where `var()` is unsupported (e.g. canvas, gradients authored in JS).
 */
export const TOKEN_HEX: Record<ChartColor, string> = {
  blue: "#3b82f6",
  violet: "#8b5cf6",
  emerald: "#10b981",
  amber: "#f59e0b",
  rose: "#f43f5e",
  cyan: "#06b6d4",
  indigo: "#6366f1",
  slate: "#64748b",
};

/**
 * Get an ordered array of color tokens for multi-series charts.
 * Cycles the default palette when more colors are requested than available.
 */
export function getSeriesColors(count: number): ChartColor[] {
  if (count <= DEFAULT_SERIES_COLORS.length) {
    return DEFAULT_SERIES_COLORS.slice(0, count);
  }
  const result: ChartColor[] = [];
  for (let i = 0; i < count; i++) {
    result.push(DEFAULT_SERIES_COLORS[i % DEFAULT_SERIES_COLORS.length]);
  }
  return result;
}

/** Convert a hex color to an rgba string with the given alpha. */
export function withAlpha(hex: string, alpha: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface SeriesLike {
  key: string;
  label?: string;
  color: ChartColor;
}

/**
 * Build a shadcn {@link ChartConfig} from chart series.
 * Each series gets a `--color-<key>` CSS variable + a human label.
 */
export function buildChartConfig(
  series: SeriesLike[],
  extra?: Record<string, { label?: string; color?: ChartColor }>,
): ChartConfig {
  const config: ChartConfig = {};
  for (const s of series) {
    config[s.key] = { label: s.label ?? s.key, color: resolveColorVar(s.color) };
  }
  if (extra) {
    for (const [key, value] of Object.entries(extra)) {
      config[key] = {
        label: value.label,
        color: value.color ? resolveColorVar(value.color) : undefined,
      };
    }
  }
  return config;
}

/**
 * Build a per-datum color config for single-series categorical charts
 * (e.g. Donut), where each slice has its own color token.
 */
export function buildCategoricalConfig(
  items: Array<{ name: string; value: number }>,
  colors: ChartColor[],
): ChartConfig {
  const config: ChartConfig = {};
  items.forEach((item, i) => {
    config[item.name] = {
      label: item.name,
      color: resolveColorVar(colors[i % colors.length]),
    };
  });
  return config;
}
