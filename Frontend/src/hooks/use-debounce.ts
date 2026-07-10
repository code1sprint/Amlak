"use client";

import * as React from "react";

/**
 * Debounce a fast-changing value, returning a new value only after the
 * supplied `delay` (in ms) has elapsed since the last change.
 *
 * Useful for search inputs where we don't want to fire a request on every
 * keystroke.
 *
 * @param value  The value to debounce.
 * @param delay  Debounce window in milliseconds (defaults to 300ms).
 * @returns      The most recent value after the delay has elapsed.
 */
export function useDebounce<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = React.useState<T>(value);

  React.useEffect(() => {
    const handle = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(handle);
  }, [value, delay]);

  return debounced;
}
