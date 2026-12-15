"use client";

import * as React from "react";
import { useTheme } from "next-themes";

import { useMounted } from "@/hooks/use-mounted";
import {
  createSnowflakes,
  getSnowflakeCount,
  getSnowflakeFillStyle,
  resolveCanAnimateSnow,
  stepSnowflakes,
  type Snowflake,
} from "./christmas-snow-utils";

/**
 * Non-interactive, lightweight winter snowfall canvas overlay for the CRM shell.
 * Pauses automatically on hidden tabs and disables itself under reduced motion.
 */
export function ChristmasSnow() {
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const [envState, setEnvState] = React.useState({
    synced: false,
    reducedMotion: false,
    isHidden: false,
  });

  const isDark = mounted && resolvedTheme === "dark";

  React.useEffect(() => {
    if (!mounted) return;

    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncEnv = () => {
      setEnvState({
        synced: true,
        reducedMotion: media.matches,
        isHidden: document.hidden,
      });
    };

    syncEnv();

    media.addEventListener("change", syncEnv);
    document.addEventListener("visibilitychange", syncEnv);

    return () => {
      media.removeEventListener("change", syncEnv);
      document.removeEventListener("visibilitychange", syncEnv);
    };
  }, [mounted]);

  const active =
    mounted &&
    resolveCanAnimateSnow(
      envState.synced,
      envState.reducedMotion,
      envState.isHidden,
    );

  React.useEffect(() => {
    if (!active) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const FRAME_INTERVAL_MS = 1000 / 30;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      // 1x DPR is visually indistinguishable for soft snowflakes and cuts fill area by up to 4x.
      canvas.width = Math.floor(width);
      canvas.height = Math.floor(height);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      flakes = createSnowflakes(getSnowflakeCount(width), width, height);
    };

    const drawFrame = (now: number) => {
      rafId = window.requestAnimationFrame(drawFrame);
      const elapsedMs = now - lastTime;
      if (elapsedMs < FRAME_INTERVAL_MS) return;

      const dt = Math.min(0.05, Math.max(0.001, elapsedMs / 1000));
      lastTime = now;
      elapsed += dt;

      stepSnowflakes(flakes, width, height, dt, elapsed);

      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = getSnowflakeFillStyle(isDark, flake.opacity);
        ctx.fill();
      }
    };

    resize();
    window.addEventListener("resize", resize);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
      ctx.clearRect(0, 0, width, height);
    };
  }, [active, isDark]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 h-full w-full print:hidden"
    />
  );
}
