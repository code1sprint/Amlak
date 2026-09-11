"use client";

import * as React from "react";
import { motion, useScroll, useSpring, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

/* ============================================================================
 * ScrollProgress — thin gradient bar tracking page scroll (fixed, top).
 * ========================================================================== */
export function ScrollProgress({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.001,
  });
  return (
    <motion.div
      aria-hidden
      style={{ scaleX }}
      className={cn(
        "fixed inset-x-0 top-0 z-[60] h-[2px] origin-right",
        "bg-gradient-to-l from-[var(--brand-primary)] via-[var(--brand-secondary)] to-[var(--chart-rose)]",
        className,
      )}
    />
  );
}

/* ============================================================================
 * GlowOrb — a single blurred, drifting accent blob.
 * ========================================================================== */
export function GlowOrb({
  className,
  color = "var(--chart-blue)",
  delay = 0,
  duration = 18,
}: {
  className?: string;
  color?: string;
  delay?: number;
  duration?: number;
}) {
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute rounded-full blur-[80px]", className)}
      style={{ background: color, animation: `landing-drift ${duration}s ease-in-out ${delay}s infinite` }}
    />
  );
}

/* ============================================================================
 * AuroraBackground — premium ambient mesh of very-subtle colored light.
 * Sits behind a section; pointer-events disabled; respects reduced-motion.
 * ========================================================================== */
export function AuroraBackground({
  className,
  variant = "hero",
}: {
  className?: string;
  variant?: "hero" | "soft" | "emerald" | "violet" | "amber" | "rose";
}) {
  const reduce = useReducedMotion();
  const presets: Record<string, { color: string; pos: string; size: string; delay?: number; dur?: number }[]> = {
    hero: [
      { color: "color-mix(in oklab, var(--brand-primary) 40%, transparent)", pos: "-top-32 -right-24", size: "h-[42rem] w-[42rem]", dur: 20 },
      { color: "color-mix(in oklab, var(--brand-secondary) 36%, transparent)", pos: "top-40 -left-32", size: "h-[40rem] w-[40rem]", dur: 24, delay: 2 },
      { color: "color-mix(in oklab, var(--chart-rose) 22%, transparent)", pos: "-bottom-40 left-1/3", size: "h-[34rem] w-[34rem]", dur: 28, delay: 4 },
    ],
    soft: [
      { color: "color-mix(in oklab, var(--brand-secondary) 22%, transparent)", pos: "-top-24 right-1/4", size: "h-[30rem] w-[30rem]", dur: 26 },
    ],
    emerald: [
      { color: "color-mix(in oklab, var(--chart-emerald) 26%, transparent)", pos: "top-10 -right-20", size: "h-[32rem] w-[32rem]", dur: 22 },
    ],
    violet: [
      { color: "color-mix(in oklab, var(--chart-violet) 26%, transparent)", pos: "-top-20 left-10", size: "h-[32rem] w-[32rem]", dur: 24 },
    ],
    amber: [
      { color: "color-mix(in oklab, var(--chart-amber) 26%, transparent)", pos: "-bottom-24 right-1/4", size: "h-[30rem] w-[30rem]", dur: 26 },
    ],
    rose: [
      { color: "color-mix(in oklab, var(--chart-rose) 26%, transparent)", pos: "top-1/4 -left-24", size: "h-[32rem] w-[32rem]", dur: 23 },
    ],
  };
  const orbs = presets[variant] ?? presets.hero;

  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {orbs.map((o, i) => (
        <div
          key={i}
          className={cn("absolute rounded-full blur-[90px] will-change-transform", o.pos, o.size)}
          style={{
            background: o.color,
            animation: reduce ? undefined : `landing-drift ${o.dur ?? 22}s ease-in-out ${o.delay ?? 0}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* ============================================================================
 * GridBackdrop — subtle grid pattern masked toward the center + top fade.
 * ========================================================================== */
export function GridBackdrop({ className, dots = false }: { className?: string; dots?: boolean }) {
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
 * NoiseOverlay — filmic grain that lifts flat backgrounds.
 * ========================================================================== */
export function NoiseOverlay({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn(
        "pointer-events-none absolute inset-0 opacity-[0.035] mix-blend-soft-light landing-noise",
        className,
      )}
    />
  );
}
