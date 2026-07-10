"use client";

/**
 * useChartFormatter — Returns memoized formatter functions for chart axes
 * and tooltips. Supports compact, standard, percent, and currency modes.
 */

import * as React from "react";

import {
  formatCompact,
  formatNumber,
  formatPercent,
  formatCurrency,
} from "@/components/analytics/lib/chart-format";

export type FormatterMode = "standard" | "compact" | "percent" | "currency";

export function useChartFormatter(mode: FormatterMode = "standard") {
  return React.useMemo(() => {
    switch (mode) {
      case "compact":
        return (v: number) => formatCompact(v);
      case "percent":
        return (v: number) => formatPercent(v);
      case "currency":
        return (v: number) => formatCurrency(v);
      default:
        return (v: number) => formatNumber(v);
    }
  }, [mode]);
}
