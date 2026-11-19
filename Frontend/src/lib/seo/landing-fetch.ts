/**
 * Server-side landing fetch for metadata, sitemap, and SSR shells.
 */

import { DEFAULT_LANDING } from "@/lib/default-landing";
import type { LandingContent, LandingFeaturedProperty } from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

export async function fetchLandingContent(): Promise<LandingContent | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/landing`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as LandingContent;
  } catch {
    return null;
  }
}

export async function fetchLandingSeo() {
  const landing = await fetchLandingContent();
  return landing?.seo ?? DEFAULT_LANDING.seo;
}

export function findFeaturedProperty(
  landing: LandingContent | null | undefined,
  rawId: string,
): LandingFeaturedProperty | null {
  const id = decodeURIComponent(rawId || "").trim();
  if (!id) return null;
  return landing?.featured?.items?.find((item) => item.id === id) ?? null;
}
