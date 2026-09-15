"use client";

export const DURATION = {
  fast: 0.35,
  normal: 0.6,
  slow: 1,
} as const;

export const EASE = {
  out: "power2.out",
  expo: "expo.out",
  soft: "power3.out",
} as const;

export const REVEAL_TRIGGER = {
  start: "top 85%",
} as const;

/** True when the user prefers reduced motion. */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
