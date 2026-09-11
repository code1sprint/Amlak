/**
 * Resolve media URLs returned by the API (often relative paths like /uploads/...).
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
  } else {
    const base = getApiBase().replace(/\/$/, "");
    url = `${base}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
  }

  if (cacheKey) {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}v=${encodeURIComponent(cacheKey)}`;
  }
  return url;
}
