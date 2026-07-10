"use client";

/**
 * useChartColors — Returns the appropriate array of Tremor color tokens
 * for a given number of series, optionally overridden by a custom list.
 */

import * as React from "react";

import type { ChartColor } from "@/components/analytics/types/analytics";
import { getSeriesColors } from "@/components/analytics/lib/chart-colors";

export function useChartColors(
  count: number,
  custom?: ChartColor[],
): ChartColor[] {
  return React.useMemo(() => {
    if (custom && custom.length > 0) return custom;
    return getSeriesColors(count);
  }, [count, custom]);
}
