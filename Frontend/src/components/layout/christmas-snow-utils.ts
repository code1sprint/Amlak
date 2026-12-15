/**
 * Pure particle math and viewport helpers for the optional Christmas snowfall canvas.
 */

export interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
}

/**
 * Scales particle count by viewport width so mobile stays uncluttered and
 * desktop monitors remain light on CPU.
 */
export function getSnowflakeCount(viewportWidth: number): number {
  if (viewportWidth < 768) return 18;
  if (viewportWidth < 1440) return 34;
  return 42;
}

/**
 * Returns true only when motion is allowed and the browser tab is active.
 */
export function shouldAnimateSnow(
  reducedMotion: boolean,
  isHidden: boolean,
): boolean {
  return !reducedMotion && !isHidden;
}

/**
 * Prevents scheduling any animation frame on mount until client reduced-motion
 * and tab-visibility checks have been read.
 */
export function resolveCanAnimateSnow(
  envSynced: boolean,
  reducedMotion: boolean,
  isHidden: boolean,
): boolean {
  return envSynced && shouldAnimateSnow(reducedMotion, isHidden);
}

/**
 * Resolves a subtle snowflake fill color suited for light warm surfaces or
 * dark burgundy surfaces without washing out text.
 */
export function getSnowflakeFillStyle(isDark: boolean, opacity: number): string {
  const clamped = Math.max(0.08, Math.min(0.85, opacity));
  if (isDark) {
    return `rgba(248, 250, 252, ${clamped.toFixed(3)})`;
  }
  const lightOpacity = Math.min(0.62, clamped * 1.15);
  return `rgba(148, 163, 184, ${lightOpacity.toFixed(3)})`;
}

/**
 * Generates initial snowflakes spread across the viewport dimensions.
 */
export function createSnowflakes(
  count: number,
  width: number,
  height: number,
  rng: () => number = Math.random,
): Snowflake[] {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  return Array.from({ length: Math.max(0, count) }, () => ({
    x: rng() * safeW,
    y: rng() * safeH,
    radius: 1.4 + rng() * 2.4,
    speedY: 16 + rng() * 22,
    driftAmp: 6 + rng() * 14,
    driftFreq: 0.45 + rng() * 0.75,
    phase: rng() * Math.PI * 2,
    opacity: 0.28 + rng() * 0.42,
  }));
}

/**
 * Advances snowflakes smoothly and wraps particles that exit viewport bounds.
 */
export function stepSnowflakes(
  flakes: Snowflake[],
  width: number,
  height: number,
  dtSeconds: number,
  elapsedSeconds: number,
): void {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);

  for (const flake of flakes) {
    flake.y += flake.speedY * dtSeconds;
    flake.x +=
      Math.sin(elapsedSeconds * flake.driftFreq + flake.phase) *
      flake.driftAmp *
      dtSeconds;

    if (flake.y - flake.radius > safeH) {
      flake.y = -flake.radius;
      flake.x = ((flake.x % safeW) + safeW) % safeW;
    } else if (flake.x < -flake.radius) {
      flake.x = safeW + flake.radius;
    } else if (flake.x > safeW + flake.radius) {
      flake.x = -flake.radius;
    }
  }
}
