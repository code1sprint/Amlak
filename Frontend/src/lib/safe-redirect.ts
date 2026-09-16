/**
 * Safe post-login redirect: only same-origin relative paths.
 * Blocks open redirects like //evil.com, https://evil.com, javascript:, etc.
 */
export function safeInternalPath(raw: string | null | undefined, fallback = "/dashboard"): string {
  if (!raw) return fallback;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return fallback;
  }
  const path = decoded.trim();
  if (!path.startsWith("/")) return fallback;
  if (path.startsWith("//")) return fallback;
  if (path.includes("://")) return fallback;
  if (/^[\\/]*\\\\/.test(path)) return fallback;
  // Disallow backslash tricks and control chars.
  if (/[\0-\x1f\x7f\\]/.test(path)) return fallback;
  return path;
}
