/**
 * Resolve media URLs returned by the API (often relative paths like /uploads/...).
 * Frontend public assets (e.g. /images/...) stay same-origin and are not prefixed
 * with the API base.
 */

import { getApiBase } from "@/services/http-client";

export function resolveMediaUrl(
  path?: string | null,
  cacheKey?: string | null,
): string | undefined {
  if (!path) return undefined;
  const trimmed = path.trim();
  if (!trimmed) return undefined;

  let url: string;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:") ||
    trimmed.startsWith("blob:")
  ) {
    url = trimmed;
  } else if (trimmed.startsWith("/uploads/") || !trimmed.startsWith("/")) {
    const base = getApiBase().replace(/\/$/, "");
    url = `${base}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
  } else {
    // Same-origin public paths such as /images/light.png
    url = trimmed;
  }

  if (cacheKey) {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}v=${encodeURIComponent(cacheKey)}`;
  }
  return url;
}
