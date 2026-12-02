"use client";

import * as React from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "framer-motion";

import { cn } from "@/lib/utils";

/* ============================================================================
 * Premium easing curves — calm, confident, never bouncy.
 * ========================================================================== */
export const EASE = {
  /** Confident ease-out (expo-like) — primary reveal easing. */
  out: [0.16, 1, 0.3, 1] as const,
  /** Soft ease for micro-interactions. */
  soft: [0.32, 0.72, 0, 1] as const,
  /** Apple-style spring-less smooth in/out. */
  smooth: [0.65, 0, 0.35, 1] as const,
};

const toFa = (n: number, locale: string) =>
  n.toLocaleString(locale, { maximumFractionDigits: 0 });

/* ============================================================================
 * Reveal — viewport-triggered entrance (fade / slide / scale / blur).
 * ========================================================================== */
export interface RevealProps extends React.ComponentProps<typeof motion.div> {
  /** Travel distance in px (negative = up). Defaults to 24. */
  y?: number;
  x?: number;
  scale?: number;
  blur?: boolean;
  delay?: number;
  duration?: number;
  /** Re-run every time it enters the viewport (default: once). */
  once?: boolean;
  amount?: number;
  as?: keyof typeof motion;
}

export function Reveal({
  y = 24,
  x = 0,
  scale = 1,
  blur = false,
  delay = 0,
  duration = 0.7,
  once = true,
  amount = 0.3,
  className,
  children,
  ...props
}: RevealProps) {
  const reduce = useReducedMotion();
  // Skip filter blur on entrance — paint-heavy and not needed for feel.
  void blur;
  const initial = reduce
    ? { opacity: 0 }
    : {
        opacity: 0,
        y,
        x,
        scale: scale === 1 ? 1 : scale,
      };

  return (
    <motion.div
      initial={initial}
      whileInView={{
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
      }}
      viewport={{ once, amount, margin: "0px 0px -10% 0px" }}
      transition={{ duration: reduce ? 0.01 : duration, delay: reduce ? 0 : delay, ease: EASE.out }}
      className={className}
      {...props}
    >
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * Stagger — parent orchestrates a sequenced reveal of its children.
 * ========================================================================== */
export function StaggerGroup({
  className,
  children,
  delay = 0,
  stagger = 0.08,
  once = true,
  amount = 0.2,
  ...props
}: React.ComponentProps<typeof motion.div> & {
  stagger?: number;
  once?: boolean;
  amount?: number;
  delay?: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount, margin: "0px 0px -8% 0px" }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: reduce ? 0 : stagger,
            delayChildren: reduce ? 0 : delay,
          },
        },
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  className,
  children,
  y = 20,
  ...props
}: React.ComponentProps<typeof motion.div> & { y?: number }) {
  const variants: Variants = {
    hidden: { opacity: 0, y },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: EASE.out },
    },
  };
  return (
    <motion.div className={className} variants={variants} {...props}>
      {children}
    </motion.div>
  );
}

/* ============================================================================
 * Counter — animated count-up triggered on view (Persian locale by default).
 * ========================================================================== */
export function Counter({
  value,
  duration = 2,
  delay = 0,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "fa-IR",
  className,
}: {
  value: number;
  duration?: number;
  delay?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  locale?: string;
  className?: string;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (!inView) return;
    // Reduced-motion: jump to the final value (via the callback, not a
    // synchronous setState in the effect body) to satisfy lint + perf rules.
    const controls = animate(0, value, {
      duration: reduce ? 0 : duration,
      delay: reduce ? 0 : delay,
      ease: EASE.out,
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [inView, value, duration, delay, reduce]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {display.toLocaleString(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
}

/* ============================================================================
 * Magnetic / TiltCard / Parallax — inert wrappers (springs removed for perf).
 * ========================================================================== */
export function Magnetic({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  as?: "div" | "a" | "button";
}) {
  return <div className={className}>{children}</div>;
}

export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  glare?: boolean;
  max?: number;
}) {
  return <div className={cn("relative", className)}>{children}</div>;
}

export function Parallax({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
}) {
  return <div className={className}>{children}</div>;
}

export { toFa };
