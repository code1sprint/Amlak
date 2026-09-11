"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Magnetic } from "@/components/landing/motion/primitives";

/* Runs synchronously before paint on the client (no SSR warning) so the
   marquee can measure + duplicate its content before the first visible frame. */
const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/* ============================================================================
 * Eyebrow — small pill label with a pulsing accent dot.
 * ========================================================================== */
export function Eyebrow({
  children,
  className,
  accent = "var(--brand-secondary)",
}: {
  children: React.ReactNode;
  className?: string;
  accent?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm",
        className,
      )}
    >
      <span className="relative flex size-1.5">
        <span
          className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60"
          style={{ background: accent }}
        />
        <span className="relative inline-flex size-1.5 rounded-full" style={{ background: accent }} />
      </span>
      {children}
    </span>
  );
}

/* ============================================================================
 * SectionHeading — eyebrow + title + description, RTL-aware, reveal on view.
 * ========================================================================== */
export function SectionHeading({
  eyebrow,
  eyebrowAccent,
  title,
  description,
  align = "center",
  className,
}: {
  eyebrow?: React.ReactNode;
  eyebrowAccent?: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "center" | "start";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4",
        align === "center" ? "items-center text-center" : "items-start text-start",
        className,
      )}
    >
      {eyebrow ? <Eyebrow accent={eyebrowAccent}>{eyebrow}</Eyebrow> : null}
      <h2 className="max-w-3xl text-balance text-3xl font-bold leading-[1.2] tracking-tight text-foreground sm:text-4xl md:text-5xl">
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            "max-w-2xl text-pretty text-base leading-8 text-muted-foreground sm:text-lg",
            align === "center" && "mx-auto",
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  );
}

/* ============================================================================
 * CTAButton — premium primary action: dark fill, sheen sweep, glow, arrow.
 * Renders as a link when `href` is provided, otherwise a button.
 * ========================================================================== */
export function CTAButton({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  className,
  icon = true,
}: {
  children: React.ReactNode;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "outline";
  size?: "md" | "lg";
  className?: string;
  icon?: boolean;
}) {
  const sizes = size === "lg" ? "h-12 px-6 text-base" : "h-11 px-5 text-sm";
  const base =
    variant === "primary"
      ? "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/15 transition-all hover:shadow-xl hover:shadow-primary/25"
      : "group relative inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card/60 text-foreground backdrop-blur-sm transition-all hover:border-foreground/20 hover:bg-card";

  const inner = (
    <>
      {variant === "primary" ? (
        <>
          {/* sheen sweep */}
          <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
          {/* top highlight */}
          <span className="absolute inset-x-0 top-0 h-px bg-white/30" />
        </>
      ) : null}
      <span className="relative z-10 inline-flex items-center gap-2 font-medium">
        {children}
        {icon ? (
          <ArrowLeftIcon className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
        ) : null}
      </span>
    </>
  );

  if (href) {
    return (
      <Magnetic strength={0.25} className="inline-flex">
        <Link href={href} className={cn(base, sizes, className)} onClick={onClick}>
          {inner}
        </Link>
      </Magnetic>
    );
  }
  return (
    <Magnetic strength={0.25} className="inline-flex">
      <button type="button" onClick={onClick} className={cn(base, sizes, className)}>
        {inner}
      </button>
    </Magnetic>
  );
}

/* ============================================================================
 * Marquee — truly seamless, gap-free infinite horizontal scroller.
 *
 * Why this exists
 * ---------------
 * The classic "duplicate the content + translateX(0 → -50%)" loop is only
 * gap-free while a single copy is at least as wide as the viewport. When the
 * content is narrower than the viewport (a short partner list on a wide
 * screen) the -50% reset momentarily exposes empty space — a visible jump.
 *
 * It is also direction-sensitive: the page is `dir="rtl"`, so flexbox anchors
 * the track to the trailing (right) edge. A leftward translateX then drags the
 * whole track off-screen to the left and leaves a gap on the right — exactly
 * the "empty gap + restart" bug that has to go away.
 *
 * How it stays seamless on every screen
 * -------------------------------------
 *   1. The marquee's own flow is pinned to LTR (`dir="ltr"`) so the track
 *      anchors to the physical left and the `translateX(0 → -50%)` keyframe
 *      scrolls content in from the right (true right-to-left motion). Each logo
 *      group keeps `dir="rtl"` so individual cards render exactly as elsewhere
 *      in the RTL layout.
 *   2. One copy of the content is measured; it is repeated enough times that a
 *      single "half" always exceeds the viewport, so the -50% reset can never
 *      reveal a gap — regardless of the number of logos or the screen width.
 *   3. The track is two identical halves animated by a pure-CSS
 *      `translateX(0 → -50%)` keyframe (linear, infinite, composited → 60fps).
 *      The loop is mathematically seamless and is never reset by JavaScript.
 * ========================================================================== */
export function Marquee({
  children,
  className,
  reverse = false,
  duration = 36,
  pauseOnHover = true,
}: {
  children: React.ReactNode;
  className?: string;
  reverse?: boolean;
  duration?: number;
  pauseOnHover?: boolean;
}) {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const sampleRef = React.useRef<HTMLDivElement>(null);
  // The track is built from two identical halves; `copies` is how many content
  // lists make up a single half, so the total rendered lists = copies * 2.
  const [copies, setCopies] = React.useState(2);

  useIsomorphicLayoutEffect(() => {
    const viewport = viewportRef.current;
    const sample = sampleRef.current;
    if (!viewport || !sample || typeof ResizeObserver === "undefined") return;

    const recompute = () => {
      const viewportWidth = viewport.offsetWidth;
      const sampleWidth = sample.offsetWidth;
      if (viewportWidth <= 0 || sampleWidth <= 0) return;
      // One half must span the viewport so the -50% reset never reveals a gap;
      // the +1 guards against sub-pixel rounding on the trailing edge.
      const needed = Math.max(2, Math.ceil(viewportWidth / sampleWidth) + 1);
      setCopies((prev) => (prev === needed ? prev : needed));
    };

    recompute();
    const observer = new ResizeObserver(recompute);
    observer.observe(viewport);
    observer.observe(sample);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={viewportRef}
      dir="ltr"
      className={cn("group relative flex overflow-hidden landing-mask-fade-x", className)}
    >
      {/* Invisible measurer: reports the natural width of one copy of the
          content so we know how many repetitions keep the rail gap-free. */}
      <div
        ref={sampleRef}
        dir="rtl"
        aria-hidden="true"
        className="pointer-events-none flex shrink-0 items-center"
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          visibility: "hidden",
          width: "max-content",
        }}
      >
        {children}
      </div>

      {/* The animated track. Two identical halves → translateX(-50%) moves it
          by exactly one half, which is visually identical to the start, so the
          loop is perfectly seamless and never restarts visually. */}
      <div
        className={cn(
          "flex shrink-0 items-center will-change-transform",
          pauseOnHover && "group-hover:[animation-play-state:paused]",
        )}
        style={{
          animation: `${reverse ? "landing-marquee-reverse" : "landing-marquee"} ${duration}s linear infinite`,
        }}
      >
        {Array.from({ length: copies * 2 }, (_, i) => (
          <div
            key={i}
            dir="rtl"
            aria-hidden={i === 0 ? undefined : true}
            className="flex shrink-0 items-center"
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}
