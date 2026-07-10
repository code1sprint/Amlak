/**
 * AMLAK CRM — Chart Utilities
 * ----------------------------
 * Pure helpers shared across chart components (no React).
 */
import type { ChartColor } from "@/components/analytics/types/analytics";
import { resolveColorVar } from "@/components/analytics/lib/chart-colors";
import { formatCompact } from "@/components/analytics/lib/chart-format";

/**
 * Y-axis tick formatter: compact notation to keep the axis uncluttered
 * and avoid overlap with Persian-locale numbers.
 */
export function compactAxisTick(value: number | string): string {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "";
  return formatCompact(n);
}

/** Resolve a color token to its CSS variable, with a safe fallback. */
export function chartColor(color: ChartColor): string {
  return resolveColorVar(color);
}

/** Build a unique SVG gradient id from a prefix + series key. */
export function gradientId(prefix: string, key: string): string {
  return `${prefix}-${key}`.replace(/[^a-zA-Z0-9_-]/g, "_");
}

/** Domain padding helper: returns [min - pad, max + pad]. */
export function paddedDomain(min: number, max: number, pad = 0.1): [number, number] {
  if (min === max) return [Math.min(0, min), max + Math.abs(max) * pad + 1];
  const range = max - min;
  return [Math.min(0, min - range * pad), max + range * pad];
}

/**
 * Is a dataset considered "empty" for chart rendering purposes?
 */
export function isDataEmpty(data: unknown[] | undefined | null): boolean {
  return !data || data.length === 0;
}
