/**
 * AMLAK CRM — Analytics Type Definitions
 * ---------------------------------------
 * Shared types for the analytics visualization layer.
 * Re-exports data types from the dashboard hook and adds chart-specific types.
 */

import type { ReactNode } from "react";

import type {
  SalesTrendPoint,
  CategoryDatum,
  MonthlyActivityPoint,
  HeatmapCell,
} from "@/hooks/use-dashboard-data";

/** Re-export data types so chart components have a single import source. */
export type {
  SalesTrendPoint,
  CategoryDatum,
  MonthlyActivityPoint,
  HeatmapCell,
};

/** Named semantic color tokens. Each maps to a `--chart-<color>` CSS variable. */
export type ChartColor =
  | "blue"
  | "emerald"
  | "amber"
  | "rose"
  | "violet"
  | "slate"
  | "cyan"
  | "indigo";

/** Maps dashboard domain concepts to their semantic color. */
export const DOMAIN_COLORS = {
  sales: "emerald",
  leads: "blue",
  revenue: "emerald",
  rent: "amber",
  sold: "rose",
  reserved: "amber",
  available: "emerald",
  rented: "blue",
  customers: "violet",
  call: "blue",
  meeting: "violet",
  visit: "emerald",
  other: "slate",
  inactive: "slate",
} as const;

/** Default ordered palette for multi-series charts. */
export const DEFAULT_SERIES_COLORS: ChartColor[] = [
  "blue",
  "violet",
  "emerald",
  "amber",
  "rose",
  "cyan",
];

/** Trend direction for KPI cards. */
export type TrendDirection = "up" | "down" | "flat";

/** Sparkline data point. */
export interface SparklinePoint {
  label: string;
  value: number;
}

/** Props for a custom tooltip rendered inside Tremor charts. */
export interface TooltipPayloadEntry {
  name: string;
  value: number | string;
  color: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

/** Configuration for a single legend item. */
export interface LegendItem {
  name: string;
  color: ChartColor | string;
  /** Whether the series is currently visible (toggle support). */
  active?: boolean;
  /** Optional value shown beside the legend item. */
  value?: string | number;
}

/** Lifecycle status every chart supports. */
export type ChartStatus = "loading" | "empty" | "error" | "success";

/** Tooltip comparison context (vs previous period). */
export interface TooltipComparison {
  previous?: number;
  /** Signed change, e.g. +12 or -3. */
  delta?: number;
  /** Pre-formatted change label, e.g. "+۱۲٪". */
  changeLabel?: string;
}

/** Shared props for an analytics chart card. */
export interface AnalyticsChartProps {
  title: string;
  subtitle?: string;
  height?: string;
  className?: string;
  actions?: ReactNode;
  footer?: ReactNode;
  /** Lifecycle status of the chart. */
  status?: ChartStatus;
  /** Optional error message shown in the error state. */
  errorMessage?: string;
  /** Optional empty-state message. */
  emptyMessage?: string;
}

/** Visual emphasis for KPI cards (establishes hierarchy). */
export type MetricEmphasis = "primary" | "default" | "compact";
