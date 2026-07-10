"use client";

/**
 * useSeriesVisibility
 * -------------------
 * Controls which series are visible in a multi-series chart, driven by the
 * interactive {@link ChartLegend}. Returns the active series + toggle helpers.
 */
import { useMemo, useState, useCallback } from "react";

export interface SeriesLike {
  key: string;
  label?: string;
}

export interface SeriesVisibilityResult<T extends SeriesLike> {
  visibleSeries: T[];
  hiddenKeys: string[];
  isHidden: (key: string) => boolean;
  toggle: (key: string) => void;
}

export function useSeriesVisibility<T extends SeriesLike>(
  series: T[],
): SeriesVisibilityResult<T> {
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());

  const toggle = useCallback((key: string) => {
    setHidden((prev) => {
      const next = new Set(prev);
      // Never allow hiding the last visible series.
      if (next.has(key)) {
        next.delete(key);
      } else if (prev.size < series.length - 1) {
        next.add(key);
      }
      return next;
    });
  }, [series.length]);

  const hiddenKeys = useMemo(() => Array.from(hidden), [hidden]);

  const visibleSeries = useMemo(
    () => series.filter((s) => !hidden.has(s.key)),
    [series, hidden],
  );

  const isHidden = useCallback((key: string) => hidden.has(key), [hidden]);

  return { visibleSeries, hiddenKeys, isHidden, toggle };
}
