"use client";

import * as React from "react";

import { useMounted } from "@/hooks/use-mounted";

const MOBILE_QUERY = "(max-width: 1023px)";

/** True below the `lg` breakpoint (matches sidebar desktop/mobile split). */
export function useIsMobile(): boolean {
  const mounted = useMounted();
  const [matches, setMatches] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return mounted ? matches : false;
}
