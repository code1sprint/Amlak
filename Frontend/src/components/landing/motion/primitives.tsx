"use client";

import * as React from "react";
import {
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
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
  const initial = reduce
    ? { opacity: 0 }
    : {
        opacity: 0,
        y,
        x,
        scale: scale === 1 ? 1 : scale,
        filter: blur ? "blur(12px)" : "blur(0px)",
      };

  return (
    <motion.div
      initial={initial}
      whileInView={{
        opacity: 1,
        y: 0,
        x: 0,
        scale: 1,
        filter: "blur(0px)",
      }}
      viewport={{ once, amount, margin: "0px 0px -10% 0px" }}
      transition={{ duration, delay, ease: EASE.out }}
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
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="show"
      viewport={{ once, amount, margin: "0px 0px -8% 0px" }}
      variants={{
        hidden: {},
        show: {
          transition: { staggerChildren: stagger, delayChildren: delay },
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
    hidden: { opacity: 0, y, filter: "blur(6px)" },
    show: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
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
 * Magnetic — element drifts toward the cursor with spring physics.
 * ========================================================================== */
export function Magnetic({
  children,
  className,
  strength = 0.35,
  as = "div",
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
  as?: "div" | "a" | "button";
}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 250, damping: 18, mass: 0.4 });
  const sy = useSpring(y, { stiffness: 250, damping: 18, mass: 0.4 });

  function onMove(e: React.MouseEvent) {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = e.clientX - (rect.left + rect.width / 2);
    const relY = e.clientY - (rect.top + rect.height / 2);
    x.set(relX * strength);
    y.set(relY * strength);
  }
  function onLeave() {
    x.set(0);
    y.set(0);
  }

  const Comp = motion[as] as typeof motion.div;
  return (
    <Comp
      ref={ref as React.Ref<HTMLDivElement>}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{ x: sx, y: sy }}
      className={className}
    >
      {children}
    </Comp>
  );
}

/* ============================================================================
 * TiltCard — 3D pointer-tracking tilt + optional glare highlight.
 * ========================================================================== */
export function TiltCard({
  children,
  className,
  glare = true,
  max = 8,
}: {
  children: React.ReactNode;
  className?: string;
  glare?: boolean;
  max?: number;
}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const srx = useSpring(rx, { stiffness: 200, damping: 16 });
  const sry = useSpring(ry, { stiffness: 200, damping: 16 });

  function onMove(e: React.MouseEvent) {
    if (reduce || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    ry.set((px - 0.5) * max * 2);
    rx.set(-(py - 0.5) * max * 2);
    gx.set(px * 100);
    gy.set(py * 100);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
  }

  const glareBg = useMotionTemplate`radial-gradient(circle at ${gx}% ${gy}%, color-mix(in oklab, var(--brand-secondary) 22%, transparent), transparent 55%)`;

  return (
    <motion.div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={{
        rotateX: srx,
        rotateY: sry,
        transformPerspective: 1000,
        transformStyle: "preserve-3d",
      }}
      className={cn("relative", className)}
    >
      {children}
      {glare ? (
        <motion.div
          aria-hidden
          style={{ background: glareBg }}
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [.group:hover_&]:opacity-100"
        />
      ) : null}
    </motion.div>
  );
}

/* ============================================================================
 * Parallax — translate child on scroll for depth. Positive speed = down.
 * ========================================================================== */
export function Parallax({
  children,
  className,
  speed = 0.3,
}: {
  children: React.ReactNode;
  className?: string;
  speed?: number;
}) {
  const reduce = useReducedMotion();
  const ref = React.useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [`${speed * 100}%`, `${-speed * 100}%`]);
  const sy = useSpring(y, { stiffness: 120, damping: 30 });
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div ref={ref} style={{ y: sy }} className={className}>
      {children}
    </motion.div>
  );
}

export { toFa };
