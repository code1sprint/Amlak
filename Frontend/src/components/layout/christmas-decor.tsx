"use client";

import * as React from "react";
import Image from "next/image";
import { SnowflakeIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { resolveEffectiveFestiveMode, useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import {
  GARLAND_BULBS,
  GARLAND_WIRE_PATH,
  MOBILE_NAV_SNOW_LAYERS,
  SNOWDRIFT_LAYERS,
  getChristmasToggleA11y,
  splitFestiveBrandName,
  type GarlandBulbTone,
  type SnowdriftDepth,
} from "./christmas-decor-utils";

const BULB_COLOR_VARS: Record<GarlandBulbTone, string> = {
  crimson: "var(--festive-crimson)",
  gold: "var(--festive-gold)",
  pine: "var(--festive-pine)",
};

/**
 * Compact one-click toggle in TopNav for enabling/disabling the Christmas layer.
 */
export function ChristmasThemeToggle() {
  const mounted = useMounted();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const toggleChristmasTheme = useUIStore((s) => s.toggleChristmasTheme);

  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);
  const { label, ariaPressed } = getChristmasToggleA11y(isFestive);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={ariaPressed}
      title={label}
      onClick={toggleChristmasTheme}
      className={cn(
        "relative transition-colors",
        isFestive && "text-[var(--festive-pine)] hover:bg-[var(--festive-pine)]/10",
      )}
    >
      <SnowflakeIcon className="size-4" />
      {isFestive ? (
        <span
          aria-hidden="true"
          className="absolute end-1 top-1 size-1.5 rounded-full bg-[var(--festive-gold)] ring-1 ring-card"
        />
      ) : null}
    </Button>
  );
}

/**
 * Ultra-slim micro-light garland anchored along the upper border of TopNav.
 * Clips cleanly to the rounded header edge without altering header height.
 */
export function ChristmasHeaderGarland() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-x-0 top-0 h-4 overflow-hidden rounded-t-[inherit] print:hidden"
    >
      <svg
        viewBox="0 0 1000 16"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <path
          d={GARLAND_WIRE_PATH}
          fill="none"
          stroke="var(--festive-pine)"
          strokeOpacity="0.38"
          strokeWidth="1.2"
        />
      </svg>
      {GARLAND_BULBS.map((bulb) => {
        const color = BULB_COLOR_VARS[bulb.tone];
        return (
          <span
            key={bulb.id}
            className="festive-bulb absolute size-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: `${bulb.xPercent}%`,
              top: `${bulb.yOffset}px`,
              backgroundColor: color,
              boxShadow: `0 0 6px 1px ${color}`,
              animationDelay: `${bulb.delaySeconds}s`,
            }}
          />
        );
      })}
    </div>
  );
}

/**
 * Minimal Santa-hat SVG accent perched cleanly on the sidebar BrandLogo corner.
 */
export function ChristmasLogoAccent() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -top-2 -start-1.5 z-10 select-none drop-shadow-xs print:hidden"
    >
      <svg
        width="20"
        height="16"
        viewBox="0 0 24 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="ltr:-scale-x-100"
      >
        <path
          d="M4 14C5.5 7.5 11.5 3.5 18 4.5C15.5 7 15.2 10 17 13.5L4 14Z"
          fill="var(--brand-secondary)"
          stroke="var(--brand-primary)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <rect
          x="3"
          y="12.5"
          width="15.5"
          height="4.2"
          rx="2.1"
          fill="#FAF8F8"
          stroke="var(--border)"
          strokeWidth="0.9"
        />
        <circle
          cx="19.5"
          cy="5.2"
          r="2.4"
          fill="#FAF8F8"
          stroke="var(--border)"
          strokeWidth="0.8"
        />
      </svg>
    </span>
  );
}

const SNOWDRIFT_LAYER_CLASSES: Record<SnowdriftDepth, string> = {
  back: "fill-sky-200/45 dark:fill-slate-200/20",
  mid: "fill-slate-100/80 dark:fill-slate-100/45",
  front: "fill-white/95 dark:fill-slate-100/90",
};

/**
 * Soft multi-layered snowbank settled along the bottom edge of the panel,
 * optionally nestled with the festive cottage/tree/snowman scene.
 * Remains non-interactive and stays beneath floating action controls and modals.
 */
export function ChristmasBottomSnow({
  showCottage = true,
}: {
  showCottage?: boolean;
}) {
  const gradId = React.useId();
  const backLayers = SNOWDRIFT_LAYERS.filter((l) => l.depth !== "front");
  const frontLayer = SNOWDRIFT_LAYERS.find((l) => l.depth === "front");

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden lg:block lg:absolute lg:inset-x-px lg:bottom-px z-20 select-none lg:rounded-b-[calc(var(--shell-radius)-1px)] print:hidden"
    >
      {/* Back & mid snow waves */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 overflow-hidden lg:h-9 lg:rounded-b-[calc(var(--shell-radius)-1px)]">
        <svg
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          {backLayers.map((layer) => (
            <path
              key={layer.depth}
              d={layer.path}
              className={SNOWDRIFT_LAYER_CLASSES[layer.depth]}
            />
          ))}
        </svg>
      </div>

      {/* Festive cottage, tree, and snowman nestled inside the snowbank */}
      {showCottage ? (
        <Image
          src="/Images/christmas-bottom-cottage-v2.webp"
          alt=""
          width={859}
          height={482}
          priority
          className="pointer-events-none absolute bottom-1 start-3 h-16 w-auto opacity-95 drop-shadow-sm sm:start-5 sm:h-20 lg:bottom-1.5 lg:start-6 lg:h-24"
        />
      ) : null}

      {/* Front snow ridge overlapping the illustration base */}
      <div className="pointer-events-none relative z-10 h-8 w-full overflow-hidden lg:h-9 lg:rounded-b-[calc(var(--shell-radius)-1px)]">
        <svg
          viewBox="0 0 1440 64"
          preserveAspectRatio="none"
          className="h-full w-full"
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
              <stop offset="100%" stopColor="#dbeafe" stopOpacity="0.92" />
            </linearGradient>
          </defs>
          {frontLayer ? (
            <path
              d={frontLayer.path}
              fill={`url(#${gradId})`}
              className="opacity-95 dark:opacity-90"
            />
          ) : null}
          {frontLayer?.crestPath ? (
            <path
              d={frontLayer.crestPath}
              fill="none"
              strokeWidth="1.5"
              className="stroke-slate-300/65 dark:stroke-white/80"
            />
          ) : null}
        </svg>
      </div>
    </div>
  );
}

/**
 * Slim snow ledge draped along the top border of MobileBottomNav (`< lg`).
 * Keeps mobile lists and forms uncluttered while echoing the desktop snowbank.
 */
export function ChristmasMobileNavSnow() {
  const gradId = React.useId();
  const backLayer = MOBILE_NAV_SNOW_LAYERS.find((l) => l.depth === "back");
  const frontLayer = MOBILE_NAV_SNOW_LAYERS.find((l) => l.depth === "front");

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 -top-[10px] z-0 h-3.5 select-none overflow-hidden print:hidden"
    >
      <svg
        viewBox="0 0 900 16"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#dbeafe" stopOpacity="0.88" />
          </linearGradient>
        </defs>
        {backLayer ? (
          <path
            d={backLayer.path}
            className="fill-sky-200/45 dark:fill-slate-200/22"
          />
        ) : null}
        {frontLayer ? (
          <path
            d={frontLayer.path}
            fill={`url(#${gradId})`}
            className="opacity-95 dark:opacity-90"
          />
        ) : null}
        {frontLayer?.crestPath ? (
          <path
            d={frontLayer.crestPath}
            fill="none"
            strokeWidth="1.2"
            className="stroke-slate-300/65 dark:stroke-white/80"
          />
        ) : null}
      </svg>
    </div>
  );
}

/**
 * Crisp vector-and-typography Christmas header lockup for the expanded sidebar.
 * Replaces raster banner images with razor-sharp Vazirmatn text, a miniature
 * SVG Santa hat perched on the brand highlight, pine/holly corner accents,
 * and subtle twinkling gold sparkles that adapt cleanly to light and dark modes.
 */
export function ChristmasSidebarBrand({ name }: { name: string }) {
  const { prefix, highlight } = splitFestiveBrandName(name);

  return (
    <div
      className={cn(
        "relative flex h-12 w-full items-center justify-center overflow-hidden rounded-xl border px-3 transition-all",
        "border-[var(--festive-gold)]/35 bg-gradient-to-l from-[var(--brand-primary)]/[0.06] via-card to-[var(--festive-pine)]/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]",
        "hover:border-[var(--festive-gold)]/60 hover:shadow-xs",
        "dark:border-[var(--festive-gold)]/25 dark:from-[var(--brand-primary)]/25 dark:via-sidebar dark:to-[var(--festive-pine)]/20 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]",
      )}
    >
      {/* Top-end pine sprig & holly berries */}
      <svg
        aria-hidden="true"
        width="30"
        height="24"
        viewBox="0 0 30 24"
        fill="none"
        className="pointer-events-none absolute -top-0.5 end-0.5 select-none opacity-85"
      >
        <path
          d="M29 1C23 4 17 7 11 9M27 5C22 8 18 11 14 14M29 1C25 7 23 12 21 17"
          stroke="var(--festive-pine)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M23 3L19 1M20 5L16 4M17 7L13 6M25 8L27 12M23 11L25 15"
          stroke="var(--festive-pine)"
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.8"
        />
        <circle cx="23.5" cy="6.5" r="2" fill="var(--festive-crimson)" />
        <circle cx="20.2" cy="8.5" r="1.8" fill="var(--festive-crimson)" />
        <circle cx="23.8" cy="10.2" r="1.6" fill="var(--festive-crimson)" />
      </svg>

      {/* Bottom-start subtle snowflake watermark */}
      <SnowflakeIcon
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 start-1.5 size-3.5 select-none text-[var(--festive-pine)]/40 dark:text-sky-200/35"
      />

      {/* Twinkling gold micro-sparkles */}
      <svg
        aria-hidden="true"
        width="10"
        height="10"
        viewBox="0 0 12 12"
        fill="none"
        className="festive-bulb pointer-events-none absolute start-3 top-1.5 select-none"
      >
        <path
          d="M6 0.5L7.1 4.9L11.5 6L7.1 7.1L6 11.5L4.9 7.1L0.5 6L4.9 4.9L6 0.5Z"
          fill="var(--festive-gold)"
        />
      </svg>
      <svg
        aria-hidden="true"
        width="7"
        height="7"
        viewBox="0 0 12 12"
        fill="none"
        style={{ animationDelay: "1.4s" }}
        className="festive-bulb pointer-events-none absolute bottom-1.5 end-7 select-none"
      >
        <path
          d="M6 0.5L7.1 4.9L11.5 6L7.1 7.1L6 11.5L4.9 7.1L0.5 6L4.9 4.9L6 0.5Z"
          fill="var(--festive-gold)"
        />
      </svg>

      {/* Main typographic lockup */}
      <span className="relative z-10 flex items-baseline gap-1.5 whitespace-nowrap font-heading">
        <span className="text-[13px] font-semibold tracking-tight text-sidebar-foreground/80">
          {prefix}
        </span>
        <span className="relative inline-block">
          {/* Crisp vector Santa hat perched on the highlighted brand word */}
          <svg
            aria-hidden="true"
            width="20"
            height="16"
            viewBox="0 0 24 20"
            fill="none"
            className="pointer-events-none absolute -top-2.5 -start-1.5 select-none drop-shadow-xs ltr:-scale-x-100"
          >
            <path
              d="M4 14C5.8 7.2 11.8 3.2 18.4 4.4C15.8 7 15.4 10 17.2 13.5L4 14Z"
              fill="var(--festive-crimson)"
              stroke="var(--brand-primary)"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <rect
              x="2.8"
              y="12.6"
              width="15.8"
              height="4"
              rx="2"
              fill="#FAF8F8"
              stroke="var(--border)"
              strokeWidth="0.8"
            />
            <circle
              cx="19.6"
              cy="5.1"
              r="2.3"
              fill="#FAF8F8"
              stroke="var(--border)"
              strokeWidth="0.75"
            />
          </svg>
          <span className="bg-gradient-to-l from-[#7a001c] via-[#480010] to-[#9a6b2d] bg-clip-text text-[19px] font-extrabold tracking-tight text-transparent dark:from-[#f8e1a6] dark:via-[#fff8e7] dark:to-[#e5b84b]">
            {highlight}
          </span>
        </span>
      </span>

      {/* Bottom warm-gold hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 bottom-0 h-[1.5px] rounded-full bg-gradient-to-l from-transparent via-[var(--festive-gold)]/70 to-transparent"
      />
    </div>
  );
}
