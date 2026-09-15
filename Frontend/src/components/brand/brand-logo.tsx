"use client";

import * as React from "react";
import Image from "next/image";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { useAgency } from "@/components/agency-provider";
import { resolveMediaUrl } from "@/utils/media";

export type BrandLogoTone = "light" | "dark";

export type BrandLogoVariant = "auto" | BrandLogoTone;

type BrandLogoProps = {
  /** Pixel size of the circular mark. */
  size?: number;
  /**
   * Which artwork to show.
   * - auto  → dark mark on light UI / light mark on dark UI (or inverted)
   * - light → always white/light mark (for dark surfaces)
   * - dark  → always dark/black mark (for light surfaces)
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
   * Force the light mark — for burgundy/dark brand panels
   * (login aside, hero overlays, etc.).
   */
  inverted?: boolean;
  priority?: boolean;
};

function isRemoteOrUpload(src: string): boolean {
  return (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("/uploads/")
  );
}

/** Resolve the correct logo file for the current context. */
export function resolveBrandLogoSrc(options: {
  variant?: BrandLogoVariant;
  inverted?: boolean;
  isDark?: boolean;
  logoLightUrl?: string;
  logoDarkUrl?: string;
}): string {
  const {
    variant = "auto",
    inverted = false,
    isDark = false,
    logoLightUrl = DEFAULT_AGENCY.logoLightUrl,
    logoDarkUrl = DEFAULT_AGENCY.logoDarkUrl,
  } = options;

  const light = logoLightUrl || DEFAULT_AGENCY.logoLightUrl;
  const dark = logoDarkUrl || DEFAULT_AGENCY.logoDarkUrl;

  if (variant === "light") return light;
  if (variant === "dark") return dark;

  // auto: white on dark surfaces, black on light surfaces
  if (inverted || isDark) return light;
  return dark;
}

/**
 * Shared brand mark + wordmark.
 * Switches light / dark assets by theme and surface automatically.
 * Agency profile overrides name + uploaded logo URLs when available.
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
  const { agency } = useAgency();
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && resolvedTheme === "dark";
  const rawSrc = resolveBrandLogoSrc({
    variant,
    inverted,
    isDark,
    logoLightUrl: agency.logoLightUrl,
    logoDarkUrl: agency.logoDarkUrl,
  });
  const src =
    resolveMediaUrl(rawSrc, agency.updatedAt) ??
    rawSrc;
  const name = agency.name || DEFAULT_AGENCY.name;
  const secondary = suffix ?? agency.suffix ?? DEFAULT_AGENCY.suffix;
  const unoptimized = isRemoteOrUpload(rawSrc);

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="relative shrink-0 overflow-hidden rounded-full ring-1 ring-border/60 shadow-sm"
        style={{ width: size, height: size }}
      >
        <Image
          src={src}
          alt={name}
          width={size}
          height={size}
          priority={priority}
          unoptimized={unoptimized}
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
          {name}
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

/** Static fallbacks for non-React consumers (metadata, content defaults). */
export const BRAND = {
  name: DEFAULT_AGENCY.name,
  shortName: DEFAULT_AGENCY.shortName,
  englishName: DEFAULT_AGENCY.englishName,
  suffix: DEFAULT_AGENCY.suffix,
  tagline: DEFAULT_AGENCY.tagline,
  logoSrc: DEFAULT_AGENCY.logoDarkUrl,
  logos: {
    light: DEFAULT_AGENCY.logoLightUrl,
    dark: DEFAULT_AGENCY.logoDarkUrl,
  },
} as const;

export const BRAND_LOGOS = BRAND.logos;
export const BRAND_LOGO_SRC = BRAND.logoSrc;
