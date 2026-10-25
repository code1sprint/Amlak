"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { ChartLoadingState } from "./ChartLoadingState";

/**
 * AMLAK CRM — Analytics barrel export
 * -----------------------------------
 * Single import surface for the analytics visualization layer.
 */

// Cards / shells
export { AnalyticsCard, type AnalyticsCardProps } from "./AnalyticsCard";
export { AnalyticsSection, type AnalyticsSectionProps } from "./AnalyticsSection";
export { MetricCard, MetricCardSkeleton, MetricCardEmpty, type MetricCardProps, type MetricColor } from "./MetricCard";

// Chart chrome
export { ChartContainer, type ChartContainerProps } from "./ChartContainer";
export { ChartHeader, ChartFooter, ChartActions, type ChartHeaderProps, type ChartFooterProps, type ChartActionsProps } from "./ChartHeader";
export { ChartTooltip, type ChartTooltipProps } from "./ChartTooltip";
export { ChartLegend, type ChartLegendProps, type ChartLegendItem } from "./ChartLegend";
export { ChartEmptyState, ChartErrorState } from "./ChartEmptyState";
export { ChartLoadingState, type ChartLoadingStateProps } from "./ChartLoadingState";
export { ChartFilters, type ChartFiltersProps, type ChartFilterItem } from "./ChartFilters";
export { Sparkline, type SparklineProps } from "./Sparkline";

// Lazy-loaded Nivo Charts with Skeleton loading state to prevent CLS
export type { AreaChartProps, AreaChartSeries } from "./charts/AreaChart";
export const AreaChart = dynamic(
  () => import("./charts/AreaChart").then((m) => m.AreaChart),
  { loading: () => React.createElement(ChartLoadingState), ssr: false },
);

export type { LineChartProps, LineChartSeries } from "./charts/LineChart";
export const LineChart = dynamic(
  () => import("./charts/LineChart").then((m) => m.LineChart),
  { loading: () => React.createElement(ChartLoadingState), ssr: false },
);

export type { BarChartProps, BarChartSeries } from "./charts/BarChart";
export const BarChart = dynamic(
  () => import("./charts/BarChart").then((m) => m.BarChart),
  { loading: () => React.createElement(ChartLoadingState), ssr: false },
);

export type { DonutChartProps } from "./charts/DonutChart";
export const DonutChart = dynamic(
  () => import("./charts/DonutChart").then((m) => m.DonutChart),
  { loading: () => React.createElement(ChartLoadingState), ssr: false },
);

export { RadialChart, type RadialChartProps } from "./charts/RadialChart";

export type { TrendChartProps } from "./charts/TrendChart";
export const TrendChart = dynamic(
  () => import("./charts/TrendChart").then((m) => m.TrendChart),
  { loading: () => React.createElement(ChartLoadingState), ssr: false },
);

export { Heatmap, type HeatmapProps } from "./charts/Heatmap";
