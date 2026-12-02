"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/* ============================================================================
 * Eyebrow — small pill label with a static accent dot (no ping).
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
        "inline-flex w-fit max-w-full items-center gap-2 self-start rounded-full border border-border/70 bg-card/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur-sm",
        className,
      )}
    >
      <span
        className="inline-flex size-1.5 rounded-full"
        style={{ background: accent }}
        aria-hidden
      />
      {children}
    </span>
  );
}

/* ============================================================================
 * SectionHeading — eyebrow + title + description, RTL-aware.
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
 * CTAButton — primary action without Magnetic spring tracking.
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
      ? "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-xl bg-primary text-primary-foreground shadow-lg shadow-primary/15 transition-shadow hover:shadow-xl hover:shadow-primary/25"
      : "group relative inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card/60 text-foreground backdrop-blur-sm transition-colors hover:border-foreground/20 hover:bg-card";

  const inner = (
    <span className="relative z-10 inline-flex items-center gap-2 font-medium">
      {children}
      {icon ? (
        <ArrowLeftIcon className="size-4 transition-transform duration-300 group-hover:-translate-x-1" />
      ) : null}
    </span>
  );

  if (href) {
    return (
      <Link href={href} className={cn(base, sizes, className)} onClick={onClick}>
        {inner}
      </Link>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cn(base, sizes, className)}>
      {inner}
    </button>
  );
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;

/* ============================================================================
 * Marquee — seamless infinite horizontal scroller (CSS transform only).
 * Pauses when off-screen; falls back to a static wrap under reduced-motion.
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
  const [copies, setCopies] = React.useState(2);
  const [inView, setInView] = React.useState(true);
  const [reduceMotion, setReduceMotion] = React.useState(false);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "80px 0px", threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduceMotion]);

  useIsomorphicLayoutEffect(() => {
    if (reduceMotion) return;
    const viewport = viewportRef.current;
    const sample = sampleRef.current;
    if (!viewport || !sample || typeof ResizeObserver === "undefined") return;

    const recompute = () => {
      const viewportWidth = viewport.offsetWidth;
      const sampleWidth = sample.offsetWidth;
      if (viewportWidth <= 0 || sampleWidth <= 0) return;
      const needed = Math.max(2, Math.ceil(viewportWidth / sampleWidth) + 1);
      setCopies((prev) => (prev === needed ? prev : needed));
    };

    recompute();
    const observer = new ResizeObserver(recompute);
    observer.observe(viewport);
    observer.observe(sample);
    return () => observer.disconnect();
  }, [reduceMotion, children]);

  if (reduceMotion) {
    return (
      <div
        ref={viewportRef}
        className={cn(
          "flex flex-wrap items-center justify-center gap-y-2 px-4",
          className,
        )}
      >
        {children}
      </div>
    );
  }

  const paused = !inView;

  return (
    <div
      ref={viewportRef}
      dir="ltr"
      className={cn("group relative flex overflow-hidden landing-mask-fade-x", className)}
    >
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

      <div
        className={cn(
          "flex shrink-0 items-center will-change-transform",
          pauseOnHover && "group-hover:[animation-play-state:paused]",
        )}
        style={{
          animation: `${reverse ? "landing-marquee-reverse" : "landing-marquee"} ${duration}s linear infinite`,
          animationPlayState: paused ? "paused" : "running",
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
