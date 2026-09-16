/**
 * AMLAK CRM — Landing CMS Service (real API)
 * Public GET for landing page; authenticated mutations for settings.
 */

import type { LandingContent, UpdateLandingInput } from "@/types";
import { DEFAULT_LANDING } from "@/lib/default-landing";
import { apiRequest, apiUpload } from "@/services/http-client";

/** Fetch landing CMS payload (public — no auth required). */
export async function getLanding(): Promise<LandingContent> {
  return apiRequest<LandingContent>("/api/v1/landing", { auth: false });
}

/** Update landing CMS (requires SETTINGS.UPDATE). */
export async function updateLanding(
  data: UpdateLandingInput,
): Promise<LandingContent> {
  return apiRequest<LandingContent>("/api/v1/landing", {
    method: "PUT",
    body: data,
  });
}

/** Upload landing media (multipart field: file). Returns public URL. */
export async function uploadLandingMedia(
  file: Blob,
  kind:
    | "hero"
    | "agent"
    | "blog"
    | "og"
    | "featured"
    | "general" = "general",
  filename = "image.webp",
  mediaId?: string,
): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("kind", kind);
  if (mediaId) {
    form.append("id", mediaId);
  }
  return apiUpload<{ url: string }>("/api/v1/landing/media", form);
}

/** Merge API payload with defaults so older documents still work. */
export function mergeLandingWithDefaults(
  data: Partial<LandingContent> | null | undefined,
): LandingContent {
  const base = structuredClone(DEFAULT_LANDING);
  if (!data) return base;
  const navLinks = (data.navLinks?.length ? data.navLinks : base.navLinks).filter(
    (l) => l.section !== "map" && l.href !== "#map",
  );
  const footer = {
    ...base.footer,
    ...data.footer,
    columns: (data.footer?.columns ?? base.footer.columns).map((col) => ({
      ...col,
      links: (col.links ?? []).filter((l) => l.href !== "#map"),
    })),
  };
  return {
    ...base,
    ...data,
    seo: { ...base.seo, ...data.seo },
    navLinks,
    visibility: { ...base.visibility, ...data.visibility, map: false },
    hero: { ...base.hero, ...data.hero },
    trustedBy: { ...base.trustedBy, ...data.trustedBy },
    smartSearch: { ...base.smartSearch, ...data.smartSearch },
    featured: {
      ...base.featured,
      ...data.featured,
      propertyIds: Array.isArray(data.featured?.propertyIds)
        ? data.featured.propertyIds
        : base.featured.propertyIds,
      items: Array.isArray(data.featured?.items)
        ? data.featured.items
        : base.featured.items,
      filters: data.featured?.filters?.length
        ? data.featured.filters
        : base.featured.filters,
    },
    map: base.map,
    categories: { ...base.categories, ...data.categories },
    why: { ...base.why, ...data.why },
    workflow: { ...base.workflow, ...data.workflow },
    analytics: { ...base.analytics, ...data.analytics },
    testimonials: { ...base.testimonials, ...data.testimonials },
    agents: { ...base.agents, ...data.agents },
    mobile: { ...base.mobile, ...data.mobile },
    blog: { ...base.blog, ...data.blog },
    faq: { ...base.faq, ...data.faq },
    cta: { ...base.cta, ...data.cta },
    footer,
    id: data.id ?? base.id,
    createdAt: data.createdAt ?? base.createdAt,
    updatedAt: data.updatedAt ?? base.updatedAt,
  };
}
