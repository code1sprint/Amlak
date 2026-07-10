"use client";

/**
 * useTooltip
 * ----------
 * Tiny state hook for chart tooltips that need to be controlled externally
 * (e.g. to lock a tooltip open, or sync hover across synced charts).
 */
import * as React from "react";

export interface TooltipState<T = unknown> {
  active: boolean;
  data: T | null;
  show: (data?: T) => void;
  hide: () => void;
}

export function useTooltip<T = unknown>(): TooltipState<T> {
  const [active, setActive] = React.useState(false);
  const [data, setData] = React.useState<T | null>(null);

  const show = React.useCallback((next?: T) => {
    setData(next ?? null);
    setActive(true);
  }, []);

  const hide = React.useCallback(() => {
    setActive(false);
  }, []);

  return React.useMemo(() => ({ active, data, show, hide }), [active, data, show, hide]);
}
