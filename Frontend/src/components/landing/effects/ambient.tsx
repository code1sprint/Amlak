"use client";

import { cn } from "@/lib/utils";

/* ============================================================================
 * ScrollProgress — removed (was continuous Framer scroll/spring work).
 * Kept as a no-op export so older imports stay type-safe without cost.
 * ========================================================================== */
export function ScrollProgress(_props: { className?: string }) {
  return null;
}

/* ============================================================================
 * GlowOrb — static soft accent blob (no drift animation).
 * ========================================================================== */
export function GlowOrb({
  className,
  color = "var(--chart-blue)",
}: {
  className?: string;
  color?: string;
  delay?: number;
  duration?: number;
}) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute rounded-full blur-3xl opacity-40", className)}
      style={{ background: color }}
    />
  );
}

/* ============================================================================
 * AuroraBackground — static soft radial washes (no infinite blur drift).
 * ========================================================================== */
export function AuroraBackground({
  className,
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "soft" | "emerald" | "violet" | "amber" | "rose";
}) {
  const presets: Record<
    string,
    { color: string; pos: string; size: string }[]
  > = {
    hero: [
      {
        color: "color-mix(in oklab, var(--brand-primary) 28%, transparent)",
        pos: "-top-24 -right-16",
        size: "h-[22rem] w-[22rem]",
      },
      {
        color: "color-mix(in oklab, var(--brand-secondary) 22%, transparent)",
        pos: "top-32 -left-20",
        size: "h-[20rem] w-[20rem]",
      },
    ],
    soft: [
      {
        color: "color-mix(in oklab, var(--brand-secondary) 18%, transparent)",
        pos: "-top-16 right-1/4",
        size: "h-[16rem] w-[16rem]",
      },
    ],
    emerald: [
      {
        color: "color-mix(in oklab, var(--chart-emerald) 18%, transparent)",
        pos: "top-8 -right-12",
        size: "h-[16rem] w-[16rem]",
      },
    ],
    violet: [
      {
        color: "color-mix(in oklab, var(--chart-violet) 18%, transparent)",
        pos: "-top-12 left-8",
        size: "h-[16rem] w-[16rem]",
      },
    ],
    amber: [
      {
        color: "color-mix(in oklab, var(--chart-amber) 18%, transparent)",
        pos: "-bottom-16 right-1/4",
        size: "h-[16rem] w-[16rem]",
      },
    ],
    rose: [
      {
        color: "color-mix(in oklab, var(--chart-rose) 18%, transparent)",
        pos: "top-1/4 -left-12",
        size: "h-[16rem] w-[16rem]",
      },
    ],
  };
  const orbs = presets[variant] ?? presets.hero;

  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
    >
      {orbs.map((o, i) => (
        <div
          key={i}
          className={cn("absolute rounded-full blur-3xl", o.pos, o.size)}
          style={{ background: o.color }}
        />
      ))}
    </div>
  );
}

/* ============================================================================
 * GridBackdrop — subtle grid pattern masked toward the center + top fade.
 * ========================================================================== */
export function GridBackdrop({
  className,
  dots = false,
}: {
  className?: string;
  dots?: boolean;
}) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 opacity-[0.55] dark:opacity-[0.4]",
        dots ? "landing-dotgrid" : "landing-grid",
        "[-webkit-mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]",
        className,
      )}
    />
  );
}

/* ============================================================================
 * NoiseOverlay — removed (SVG feTurbulence was expensive). No-op export.
 * ========================================================================== */
export function NoiseOverlay(_props: { className?: string }) {
  return null;
}
