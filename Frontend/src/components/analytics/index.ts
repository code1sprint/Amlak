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

// Charts
export { AreaChart, type AreaChartProps, type AreaChartSeries } from "./charts/AreaChart";
export { LineChart, type LineChartProps, type LineChartSeries } from "./charts/LineChart";
export { BarChart, type BarChartProps, type BarChartSeries } from "./charts/BarChart";
export { DonutChart, type DonutChartProps } from "./charts/DonutChart";
export { RadialChart, type RadialChartProps } from "./charts/RadialChart";
export { TrendChart, type TrendChartProps } from "./charts/TrendChart";
export { Heatmap, type HeatmapProps } from "./charts/Heatmap";
