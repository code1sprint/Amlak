"use client";

import * as React from "react";
import Image from "next/image";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";

/**
 * Logo assets for املاک پالیز
 * ---------------------------
 * gold  → primary brand identity (metallic seal)
 * light → white mono for dark UI / brand surfaces
 * dark  → black mono for light UI / tiny sizes
 */
export const BRAND_LOGOS = {
  gold: "/images/paliz-logo.png",
  light: "/images/light.png",
  dark: "/images/dark.png",
} as const;

export type BrandLogoTone = keyof typeof BRAND_LOGOS;

/** Canonical default (gold) — kept for favicon / metadata consumers. */
export const BRAND_LOGO_SRC = BRAND_LOGOS.gold;

export const BRAND = {
  name: "املاک پالیز",
  shortName: "پالیز",
  englishName: "PALIZ",
  suffix: "REAL ESTATE",
  tagline: "خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای",
  logoSrc: BRAND_LOGO_SRC,
  logos: BRAND_LOGOS,
} as const;

/**
 * Below this size (px) gold gradients muddy — prefer mono marks.
 * Only applies in light theme when variant="auto".
 */
const MONO_SIZE_THRESHOLD = 28;

export type BrandLogoVariant = "auto" | BrandLogoTone;

type BrandLogoProps = {
  /** Pixel size of the circular mark. */
  size?: number;
  /**
   * Which artwork to show.
   * - auto  → gold (light UI) / light (dark UI); tiny light-UI → dark mono
   * - gold  → always metallic brand seal
   * - light → always white mono
   * - dark  → always black mono
   */
  variant?: BrandLogoVariant;
  /** Show the wordmark next to the mark. */
  showName?: boolean;
  /** Optional secondary line (e.g. CRM / REAL ESTATE). */
  showSuffix?: boolean;
  /** Override the secondary label. */
  suffix?: string;
  className?: string;
  nameClassName?: string;
  /**
   * Force the light (white) mark — for burgundy/dark brand panels
   * (login aside, hero overlays, etc.).
   */
  inverted?: boolean;
  priority?: boolean;
};

/** Resolve the correct logo file for the current context. */
export function resolveBrandLogoSrc(options: {
  variant?: BrandLogoVariant;
  inverted?: boolean;
  isDark?: boolean;
  size?: number;
}): string {
  const { variant = "auto", inverted = false, isDark = false, size = 36 } = options;

  if (variant !== "auto") return BRAND_LOGOS[variant];
  if (inverted) return BRAND_LOGOS.light;
  if (isDark) return BRAND_LOGOS.light;
  if (size <= MONO_SIZE_THRESHOLD) return BRAND_LOGOS.dark;
  return BRAND_LOGOS.gold;
}

/**
 * Shared brand mark + wordmark for املاک پالیز.
 * Switches gold / light / dark assets by theme and surface automatically.
 */
export function BrandLogo({
  size = 36,
  variant = "auto",
  showName = false,
  showSuffix = false,
  suffix,
  className,
  nameClassName,
  inverted = false,
  priority = false,
}: BrandLogoProps) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Before hydration, prefer gold to avoid mono flash on light pages.
  const isDark = mounted && resolvedTheme === "dark";
  const src = resolveBrandLogoSrc({ variant, inverted, isDark, size });
  const secondary = suffix ?? BRAND.suffix;

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="relative shrink-0 overflow-hidden rounded-full ring-1 ring-border/60 shadow-sm"
        style={{ width: size, height: size }}
      >
        <Image
          src={src}
          alt={BRAND.name}
          width={size}
          height={size}
          priority={priority}
          className="size-full object-cover"
        />
      </span>
      {showName ? (
        <span
          className={cn(
            "overflow-hidden whitespace-nowrap font-heading text-base font-bold tracking-tight",
            inverted ? "text-primary-foreground" : "text-foreground",
            nameClassName,
          )}
        >
          {BRAND.name}
          {showSuffix ? (
            <span
              className={cn(
                "ms-1.5 font-light",
                inverted ? "text-primary-foreground/70" : "text-muted-foreground",
              )}
            >
              {secondary}
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
