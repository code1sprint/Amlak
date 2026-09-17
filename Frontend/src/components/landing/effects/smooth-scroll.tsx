"use client";

import * as React from "react";

/**
 * Smooth scrolling wrapper — Lenis disabled; renders children as-is.
 * Native CSS `scroll-behavior: smooth` (globals.css) handles anchors.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
