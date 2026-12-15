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
  SNOWDRIFT_LAYERS,
  getChristmasToggleA11y,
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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-20 select-none lg:absolute lg:inset-x-px lg:bottom-px lg:rounded-b-[calc(var(--shell-radius)-1px)] print:hidden"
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
