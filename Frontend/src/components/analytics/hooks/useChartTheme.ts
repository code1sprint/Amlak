"use client";

/**
 * useChartTheme — Returns theme-aware chart configuration.
 * Reads the current dark/light mode and provides appropriate styling.
 */

import * as React from "react";

export interface ChartTheme {
  isDark: boolean;
  gridColor: string;
  axisColor: string;
  tooltipBackground: string;
  tooltipBorder: string;
}

export function useChartTheme(): ChartTheme {
  const [isDark, setIsDark] = React.useState(false);

  React.useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains("dark"));
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    setIsDark(document.documentElement.classList.contains("dark"));
    return () => observer.disconnect();
  }, []);

  return React.useMemo(
    () => ({
      isDark,
      gridColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)",
      axisColor: isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.45)",
      tooltipBackground: isDark ? "oklch(0.205 0 0)" : "oklch(1 0 0)",
      tooltipBorder: isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.08)",
    }),
    [isDark],
  );
}
