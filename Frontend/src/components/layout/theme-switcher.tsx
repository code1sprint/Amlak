"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { MoonIcon, SunIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";

/**
 * One-click light / dark toggle (no dropdown).
 * Uses resolved theme so "system" still maps to the correct next flip.
 */
export function ThemeSwitcher() {
  const { resolvedTheme, setTheme, forcedTheme } = useTheme();
  const mounted = useMounted();
  const isForced = mounted && Boolean(forcedTheme);
  const isDark = mounted && (forcedTheme === "dark" || resolvedTheme === "dark");

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      disabled={isForced}
      title={isForced ? "در حالت کریسمس تم دارک سرمه‌ای فعال است" : undefined}
      aria-label={
        isForced
          ? "در حالت کریسمس تم دارک سرمه‌ای فعال است"
          : isDark
            ? "حالت روشن"
            : "حالت تیره"
      }
      onClick={() => {
        if (!isForced) setTheme(isDark ? "light" : "dark");
      }}
    >
      {isDark ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
    </Button>
  );
}
