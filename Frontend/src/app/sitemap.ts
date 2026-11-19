import type { MetadataRoute } from "next";

import { fetchLandingContent } from "@/lib/seo/landing-fetch";
import { PUBLIC_SITE_ORIGIN, absoluteUrl } from "@/lib/seo/metadata";

/**
 * Marketing sitemap only — featured publicId (`lst_*`) items from landing API.
 * Never includes CRM hosts, /tv, /offline, or filter query URLs.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const landing = await fetchLandingContent();
  const lastModified = landing?.updatedAt
    ? new Date(landing.updatedAt)
    : undefined;

  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: PUBLIC_SITE_ORIGIN + "/",
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: absoluteUrl("/about"),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/listings"),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "daily",
      priority: 0.9,
    },
  ];

  const items = landing?.featured?.items ?? [];
  const listingEntries: MetadataRoute.Sitemap = items
    .filter((item) => typeof item.id === "string" && item.id.startsWith("lst_"))
    .map((item) => ({
      url: absoluteUrl(`/listings/${encodeURIComponent(item.id)}`),
      ...(lastModified ? { lastModified } : {}),
      changeFrequency: "daily" as const,
      priority: 0.8,
    }));

  return [...staticEntries, ...listingEntries];
}
