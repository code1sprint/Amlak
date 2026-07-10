"use client";

import * as React from "react";

/**
 * Returns `true` once the component has mounted on the client.
 *
 * Helpful for avoiding hydration mismatches when rendering values that
 * only exist in the browser (e.g. resolved theme from next-themes).
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  return mounted;
}
