"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

export type ErrorKind = "not-found" | "error";

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Architectural villa + survey lot — the visual heart of every error page.
 * 404: a dashed empty plot and a room that drifted off the plan.
 * 500: caution tape across the door and a cracked façade.
 */
export function ErrorIllustration({
  kind,
  className,
}: {
  kind: ErrorKind;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const rawId = React.useId().replace(/:/g, "");
  const uid = `err-${rawId}`;

  return (
    <motion.div
      aria-hidden
      className={cn("relative mx-auto aspect-square w-full max-w-[440px]", className)}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.9, ease: EASE }}
    >
      <svg
        viewBox="0 0 520 500"
        className="relative z-10 h-full w-full overflow-visible"
        fill="none"
      >
        <defs>
          <linearGradient id={`${uid}-roof`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#702020" />
            <stop offset="100%" stopColor="#480010" />
          </linearGradient>
          <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--card)" />
            <stop offset="100%" stopColor="var(--muted)" />
          </linearGradient>
          <linearGradient id={`${uid}-wall-r`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--muted)" />
            <stop offset="100%" stopColor="color-mix(in oklab, var(--foreground) 18%, var(--muted))" />
          </linearGradient>
          <linearGradient id={`${uid}-glow`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f3d5a0" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#c9843a" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id={`${uid}-lot`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a9a7a" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#5d6b52" stopOpacity="0.2" />
          </linearGradient>
          <filter id={`${uid}-soft`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="14" stdDeviation="16" floodColor="#480010" floodOpacity="0.18" />
          </filter>
        </defs>

        {/* Ground shadow */}
        <ellipse cx="260" cy="428" rx="168" ry="22" className="fill-foreground/10 dark:fill-black/40" />

        {/* Garden lot */}
        <path
          d="M260 348 L400 400 L260 452 L120 400 Z"
          fill={`url(#${uid}-lot)`}
          className="stroke-foreground/15"
          strokeWidth="1"
        />
        <path
          d="M260 360 L372 402 L260 444 L148 402 Z"
          className="stroke-foreground/10"
          strokeDasharray="5 6"
        />

        {/* Cypress pair */}
        <Tree x={118} y={318} />
        <Tree x={402} y={326} />

        {/* Villa body */}
        <g filter={`url(#${uid}-soft)`}>
          {/* Left wall */}
          <path d="M168 250 L260 284 L260 392 L168 358 Z" fill={`url(#${uid}-wall)`} />
          {/* Right wall */}
          <path d="M260 284 L352 250 L352 358 L260 392 Z" fill={`url(#${uid}-wall-r)`} />
          {/* Roof left */}
          <path d="M168 250 L260 186 L260 284 Z" fill={`url(#${uid}-roof)`} />
          {/* Roof right */}
          <path d="M260 186 L352 250 L260 284 Z" fill="#5a1418" />
          {/* Ridge highlight */}
          <path d="M260 186 L260 284" stroke="#f6eee8" strokeOpacity="0.28" strokeWidth="1.5" />

          {/* Windows — left façade */}
          <Window x1={196} y1={292} x2={228} y2={304} x3={228} y3={332} x4={196} y4={320} glow={uid} lit />
          <Window x1={196} y1={338} x2={228} y2={350} x3={228} y3={372} x4={196} y4={360} glow={uid} lit={kind === "not-found"} />

          {/* Windows — right façade */}
          <Window x1={284} y1={300} x2={320} y2={286} x3={320} y3={314} x4={284} y4={328} glow={uid} lit />
          <Window x1={284} y1={344} x2={320} y2={330} x3={320} y3={354} x4={284} y4={368} glow={uid} lit={kind !== "error"} />

          {/* Door */}
          <path
            d="M242 356 L260 364 L260 392 L242 384 Z"
            className="fill-[var(--brand-primary)]"
          />
          <circle cx="254" cy="376" r="1.6" className="fill-[var(--chart-amber)]" />
        </g>

        {kind === "error" ? <CrackOverlay /> : null}
        {kind === "error" ? <CautionTape /> : null}

        {/* Chimney */}
        <path d="M292 214 L308 222 L308 246 L292 238 Z" fill="#702020" />
        <path d="M290 210 L312 220 L308 222 L292 214 Z" fill="#480010" />

        {kind === "not-found" ? <MissingPlot uid={uid} reduce={!!reduce} /> : null}
      </svg>

      {/* Floating ornaments sit in HTML so motion transforms stay crisp */}
      <FloatingOrnaments kind={kind} reduce={!!reduce} />
    </motion.div>
  );
}

function Tree({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx="0" cy="46" rx="10" ry="4" className="fill-foreground/10" />
      <path d="M0 0 L12 36 L-12 36 Z" className="fill-[color-mix(in_oklab,var(--success)_70%,#1a2e22)]" />
      <path d="M0 10 L9 38 L-9 38 Z" className="fill-[color-mix(in_oklab,var(--success)_50%,#0f1f16)]" />
      <rect x="-2" y="36" width="4" height="10" rx="1" className="fill-[#6b4a32]" />
    </g>
  );
}

function Window({
  x1,
  y1,
  x2,
  y2,
  x3,
  y3,
  x4,
  y4,
  glow,
  lit,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3: number;
  y3: number;
  x4: number;
  y4: number;
  glow: string;
  lit?: boolean;
}) {
  return (
    <path
      d={`M${x1} ${y1} L${x2} ${y2} L${x3} ${y3} L${x4} ${y4} Z`}
      fill={lit ? `url(#${glow}-glow)` : "color-mix(in oklab, var(--foreground) 18%, transparent)"}
      className={lit ? "animate-pulse" : undefined}
      style={lit ? { animationDuration: "3.6s" } : undefined}
    />
  );
}

function CrackOverlay() {
  return (
    <path
      d="M248 270 L256 292 L246 310 L258 334 L250 356"
      className="stroke-foreground/50"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function CautionTape() {
  return (
    <g>
      <path
        d="M176 348 L344 308"
        stroke="#c9a227"
        strokeWidth="8"
        strokeOpacity="0.92"
      />
      <path
        d="M176 348 L344 308"
        stroke="#1a1208"
        strokeWidth="8"
        strokeDasharray="10 8"
        strokeOpacity="0.7"
      />
    </g>
  );
}

function MissingPlot({ uid, reduce }: { uid: string; reduce: boolean }) {
  return (
    <g>
      <path
        d="M372 392 L456 360 L456 408 L372 440 Z"
        fill={`url(#${uid}-lot)`}
        className="stroke-[var(--brand-secondary)]"
        strokeWidth="1.4"
        strokeDasharray="7 6"
      />
      <motion.g
        animate={reduce ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 5.5, repeat: Infinity, ease: "easeInOut" }}
      >
        <path
          d="M396 348 L436 332 L436 360 L396 376 Z"
          className="fill-card stroke-[var(--brand-secondary)]"
          strokeWidth="1.4"
          strokeDasharray="4 4"
        />
        <path d="M406 352 L426 344 L426 356 L406 364 Z" className="fill-[var(--brand-tint)]" />
      </motion.g>
    </g>
  );
}

function FloatingOrnaments({
  kind,
  reduce,
}: {
  kind: ErrorKind;
  reduce: boolean;
}) {
  return (
    <>
      <motion.div
        className="absolute left-[6%] top-[8%] size-16 text-[var(--brand-secondary)]"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: "linear" }}
      >
        <CompassRose />
      </motion.div>

      <motion.div
        className="absolute right-[4%] top-[18%] w-14 text-[var(--chart-amber)]"
        animate={reduce ? undefined : { y: [0, -12, 0], rotate: [-8, 8, -8] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <AntiqueKey />
      </motion.div>

      <motion.div
        className="absolute bottom-[6%] left-[10%]"
        animate={reduce ? undefined : { y: [0, -10, 0] }}
        transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
      >
        <MapPinBadge label={kind === "not-found" ? "؟" : "!"} />
      </motion.div>

      <motion.div
        className="absolute right-[8%] bottom-[14%] rounded-xl border border-border/70 bg-card/80 px-3 py-1.5 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-md"
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.6, ease: EASE }}
      >
        {kind === "not-found" ? "پلاک — ثبت نشده" : "بازدید — متوقف"}
      </motion.div>
    </>
  );
}

function CompassRose() {
  return (
    <svg viewBox="0 0 64 64" className="h-full w-full">
      <circle cx="32" cy="32" r="30" className="fill-card/70 stroke-border" strokeWidth="1" />
      <circle cx="32" cy="32" r="22" className="stroke-foreground/15" strokeDasharray="2 3" />
      <path d="M32 8 L36 32 L32 28 L28 32 Z" className="fill-[var(--brand-primary)]" />
      <path d="M32 56 L28 32 L32 36 L36 32 Z" className="fill-foreground/40" />
      <path d="M8 32 L32 28 L28 32 L32 36 Z" className="fill-foreground/25" />
      <path d="M56 32 L32 36 L36 32 L32 28 Z" className="fill-foreground/25" />
      <circle cx="32" cy="32" r="3" className="fill-[var(--chart-amber)]" />
    </svg>
  );
}

function AntiqueKey() {
  return (
    <svg viewBox="0 0 56 88" className="h-auto w-full drop-shadow-md">
      <circle cx="28" cy="18" r="14" className="stroke-[var(--chart-amber)]" strokeWidth="4" fill="none" />
      <circle cx="28" cy="18" r="6" className="stroke-[var(--chart-amber)]" strokeWidth="3" fill="none" />
      <path
        d="M28 32 V74 M28 58 H40 M28 68 H38"
        className="stroke-[var(--chart-amber)]"
        strokeWidth="4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MapPinBadge({ label }: { label: string }) {
  return (
    <div className="relative flex size-12 items-center justify-center">
      <svg viewBox="0 0 48 56" className="absolute inset-0 h-full w-full">
        <path
          d="M24 4 C13 4 6 12 6 22 C6 34 24 52 24 52 C24 52 42 34 42 22 C42 12 35 4 24 4 Z"
          className="fill-[var(--brand-primary)]"
        />
        <circle cx="24" cy="22" r="8" className="fill-[var(--brand-primary-foreground)]" />
      </svg>
      <span className="relative z-10 -translate-y-1 text-sm font-bold text-[var(--brand-primary)]">
        {label}
      </span>
    </div>
  );
}
