"use client";

import * as React from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";

/* ============================================================================
 * Chart primitives — self-contained, animated, theme-aware SVG widgets.
 * Colors resolve to CSS chart tokens so they adapt to light/dark.
 * ========================================================================== */

/** Build a smooth (Catmull-Rom → bezier) SVG path from a value series. */
function smoothPath(values: number[], w: number, h: number, pad = 4) {
  const max = Math.max(...values);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = (w - pad * 2) / (values.length - 1);
  const pts = values.map((v, i) => [pad + i * step, h - pad - ((v - min) / range) * (h - pad * 2)]);

  const d = pts.reduce((acc, [x, y], i) => {
    if (i === 0) return `M ${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${acc} C ${cx},${py} ${cx},${y} ${x},${y}`;
  }, "");
  const area = `${d} L ${pts[pts.length - 1][0]},${h - pad} L ${pts[0][0]},${h - pad} Z`;
  return { line: d, area, last: pts[pts.length - 1] };
}

export function MiniAreaChart({
  values,
  color = "var(--chart-blue)",
  className,
  height = 120,
  duration = 1.4,
  delay = 0,
  fill = true,
}: {
  values: number[];
  color?: string;
  className?: string;
  height?: number;
  duration?: number;
  delay?: number;
  fill?: boolean;
}) {
  const id = React.useId();
  const ref = React.useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const W = 320;
  const H = height;
  const { line, area, last } = smoothPath(values, W, H);

  return (
    <svg
      ref={ref}
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      className={cn("h-full w-full", className)}
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {fill ? (
        <motion.path
          d={area}
          fill={`url(#${id}-fill)`}
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.8, delay: delay + 0.3 }}
        />
      ) : null}

      <motion.path
        d={line}
        fill="none"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={{ pathLength: reduce ? 1 : 0 }}
        animate={inView ? { pathLength: 1 } : {}}
        transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
      />
      {/* end dot */}
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={3.5}
        fill={color}
        initial={{ scale: 0, opacity: 0 }}
        animate={inView ? { scale: 1, opacity: 1 } : {}}
        transition={{ duration: 0.4, delay: delay + duration }}
      />
    </svg>
  );
}

export function MiniBarChart({
  values,
  colors,
  className,
  height = 120,
  delay = 0,
}: {
  values: number[];
  colors?: string[];
  className?: string;
  height?: number;
  delay?: number;
}) {
  const ref = React.useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const max = Math.max(...values) || 1;
  const palette = colors ?? [
    "var(--chart-blue)",
    "var(--chart-violet)",
    "var(--chart-emerald)",
    "var(--chart-amber)",
    "var(--chart-rose)",
    "var(--chart-cyan)",
  ];

  return (
    <div
      ref={ref}
      className={cn("flex items-end justify-between gap-1.5", className)}
      style={{ height }}
    >
      {values.map((v, i) => {
        const h = (v / max) * 100;
        return (
          <motion.div
            key={i}
            className="relative w-full origin-bottom overflow-hidden rounded-t-md"
            style={{ background: palette[i % palette.length], height: `${h}%`, minHeight: 4 }}
            initial={{ scaleY: 0, opacity: 0 }}
            animate={inView ? { scaleY: 1, opacity: 0.9 } : {}}
            transition={{ duration: 0.7, delay: delay + i * 0.06, ease: [0.16, 1, 0.3, 1] }}
          />
        );
      })}
    </div>
  );
}

export function MiniDonut({
  segments,
  size = 120,
  thickness = 12,
  delay = 0,
  className,
}: {
  segments: { value: number; color: string }[];
  size?: number;
  thickness?: number;
  delay?: number;
  className?: string;
}) {
  const ref = React.useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const total = segments.reduce((s, x) => s + x.value, 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  // Build arc list with cumulative offsets in a pure way (no render reassignment).
  const arcs = segments.reduce<
    { color: string; len: number; offset: number; i: number }[]
  >((list, seg, i) => {
    const prev = list.length ? list[list.length - 1].offset + list[list.length - 1].len : 0;
    const len = (seg.value / total) * c;
    return [...list, { color: seg.color, len, offset: prev, i }];
  }, []);

  return (
    <svg ref={ref} viewBox={`0 0 ${size} ${size}`} className={cn(className)} style={{ width: size, height: size }}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--border)"
        strokeWidth={thickness}
        opacity={0.6}
      />
      {arcs.map((arc) => (
        <motion.circle
          key={arc.i}
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={arc.color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${arc.len} ${c - arc.len}`}
          strokeDashoffset={-arc.offset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          initial={{ opacity: 0 }}
          animate={inView ? { opacity: 1 } : {}}
          transition={{ duration: 0.5, delay: delay + arc.i * 0.12 }}
        />
      ))}
    </svg>
  );
}

/** Tiny inline sparkline (no axes) for KPI cards. */
export function Sparkline({
  values,
  color = "var(--chart-emerald)",
  className,
  height = 36,
}: {
  values: number[];
  color?: string;
  className?: string;
  height?: number;
}) {
  const { line } = smoothPath(values, 120, height, 2);
  return (
    <svg viewBox={`0 0 120 ${height}`} preserveAspectRatio="none" className={cn("w-full", className)} style={{ height }}>
      <path d={line} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
