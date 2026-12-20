"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

import { useMounted } from "@/hooks/use-mounted";
import {
  resolveEffectiveFestiveDarkNavy,
  useUIStore,
} from "@/store/ui-store";

export function ThemeProvider({
  children,
  forcedTheme,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  const mounted = useMounted();
  const panelShellMounted = useUIStore((s) => s.panelShellMounted);
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const forceFestiveDark = resolveEffectiveFestiveDarkNavy(
    mounted,
    panelShellMounted,
    christmasTheme,
  );

  return (
    <NextThemesProvider
      forcedTheme={forceFestiveDark ? "dark" : forcedTheme}
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
