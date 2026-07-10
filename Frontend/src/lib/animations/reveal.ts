"use client";

import { gsap, registerGsap } from "@/lib/animations/register";
import { DURATION, EASE, REVEAL_TRIGGER, prefersReducedMotion } from "@/lib/animations/constants";

export interface RevealOptions {
  /** Vertical travel in px (default 80). */
  y?: number;
  /** Blur radius in px (default 10). */
  blur?: number;
  /** Scale from (default 1 = no scale). */
  scale?: number;
  duration?: number;
  delay?: number;
  /** Viewport start position. */
  start?: string;
  /** Re-run each time it enters (default once). */
  once?: boolean;
  /** Stagger children inside `scope` instead of the element itself. */
  stagger?: number;
  /** Selector for stagger children (defaults to direct element children). */
  items?: string;
  ease?: string;
}

/**
 * animateReveal — the canonical viewport reveal (opacity + y + blur).
 *
 *   • Plays a `from`→`to` tween bound to a ScrollTrigger.
 *   • When `stagger` is given, the target acts as a scope and its children
 *     animate in sequence (grid/list reveals).
 *   • Respects `prefers-reduced-motion` (instantly shows content).
 *
 * Returns the timeline for manual control; within a `useGSAP` scope, GSAP
 * cleans everything up automatically on revert.
 */
export function animateReveal(
  scope: HTMLElement | null,
  opts: RevealOptions = {},
): gsap.core.Timeline | null {
  if (!scope) return null;
  registerGsap();

  const {
    y = 80,
    blur = 10,
    scale = 1,
    duration = DURATION.slow,
    delay = 0,
    start = REVEAL_TRIGGER.start,
    once = true,
    stagger = 0,
    items,
    ease = EASE.expo,
  } = opts;

  const targets: gsap.TweenTarget = stagger
    ? items
      ? scope.querySelectorAll(items)
      : Array.from(scope.children)
    : scope;

  if (prefersReducedMotion()) {
    gsap.set(targets, { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" });
    return null;
  }

  const tl = gsap.timeline({
    defaults: { ease, duration },
    scrollTrigger: {
      trigger: scope,
      start,
      toggleActions: once
        ? "play none none none"
        : "play none none reverse",
    },
  });

  tl.from(targets, {
    opacity: 0,
    y,
    scale: scale === 1 ? 1 : scale,
    filter: `blur(${blur}px)`,
    stagger: stagger || undefined,
    delay,
  });

  return tl;
}
