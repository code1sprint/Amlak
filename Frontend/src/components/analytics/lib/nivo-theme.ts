/**
 * Shared Nivo theme + axis helpers so every cartesian chart uses the same
 * muted ticks, dashed grid, and Persian-friendly axis titles.
 */
import type { PartialTheme } from "@nivo/theming";

import { compactAxisTick } from "@/components/analytics/lib/chart-utils";

type AxisConfig = {
  tickSize: number;
  tickPadding: number;
  tickRotation: number;
  format?: (value: string | number) => string;
  legend?: string;
  legendPosition: "start" | "middle" | "end";
  legendOffset: number;
};

const AXIS_TEXT = {
  fill: "var(--muted-foreground)",
  fontSize: 11,
  fontFamily: "inherit",
} as const;

export const NIVO_THEME: PartialTheme = {
  background: "transparent",
  text: AXIS_TEXT,
  axis: {
    domain: { line: { stroke: "transparent", strokeWidth: 0 } },
    ticks: {
      line: { stroke: "transparent", strokeWidth: 0 },
      text: AXIS_TEXT,
    },
    legend: { text: { ...AXIS_TEXT, fontWeight: 500 } },
  },
  grid: {
    line: {
      stroke: "var(--border)",
      strokeOpacity: 0.45,
      strokeDasharray: "3 3",
      strokeWidth: 1,
    },
  },
  crosshair: {
    line: {
      stroke: "var(--border)",
      strokeWidth: 1,
      strokeOpacity: 1,
      strokeDasharray: "3 3",
    },
  },
  tooltip: {
    container: {
      background: "transparent",
      boxShadow: "none",
      padding: 0,
      border: "none",
    },
  },
};

export function nivoValueAxis(legend?: string): AxisConfig {
  return {
    tickSize: 0,
    tickPadding: 8,
    tickRotation: 0,
    format: (v) => compactAxisTick(typeof v === "number" ? v : Number(v)),
    legend: legend || undefined,
    legendPosition: "middle",
    legendOffset: -48,
  };
}

export function nivoCategoryAxis(legend?: string, tickRotation = 0): AxisConfig {
  return {
    tickSize: 0,
    tickPadding: tickRotation ? 12 : 16,
    tickRotation,
    legend: legend || undefined,
    legendPosition: "middle",
    legendOffset: tickRotation ? 64 : 40,
  };
}

export function nivoMargins(opts: {
  hasValueLegend?: boolean;
  categoryRotation?: boolean;
  horizontal?: boolean;
}): { top: number; right: number; bottom: number; left: number } {
  if (opts.horizontal) {
    return {
      top: 12,
      right: 24,
      bottom: opts.hasValueLegend ? 56 : 36,
      left: 120,
    };
  }
  return {
    top: 16,
    right: 16,
    bottom: opts.categoryRotation ? 92 : 68,
    left: opts.hasValueLegend ? 72 : 52,
  };
}
