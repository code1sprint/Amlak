/**
 * Public-site metadata helpers — absolute URLs for amlakepaliz.ir only.
 * CRM hosts must not inherit marketing index signals (see robots.ts + layouts).
 */

import type { Metadata } from "next";

export const PUBLIC_SITE_ORIGIN = "https://amlakepaliz.ir";

export type BuildPageMetaInput = {
  title: string;
  description: string;
  /** Pathname only, e.g. "/", "/about", "/listings", "/listings/lst_…" */
  path: string;
  images?: string[];
  siteName: string;
  keywords?: string[];
  noIndex?: boolean;
};

/** Resolve a site path to an absolute marketing URL. */
export function absoluteUrl(path: string): string {
  const raw = path.trim() || "/";
  const normalized = raw.startsWith("/") ? raw : `/${raw}`;
  return new URL(normalized, PUBLIC_SITE_ORIGIN).toString();
}

function toAbsoluteImage(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return absoluteUrl(trimmed.startsWith("/") ? trimmed : `/${trimmed}`);
}

/** Truncate Unicode-aware title while keeping brand suffix when possible. */
export function truncateTitle(title: string, max = 60): string {
  const t = title.trim();
  if ([...t].length <= max) return t;
  const chars = [...t];
  return `${chars.slice(0, Math.max(0, max - 1)).join("")}…`;
}

/** Pad a short description toward 140 chars without inventing business claims. */
export function padDescription(
  description: string,
  pad = " — فایل ویژهٔ املاک پالیز",
  min = 140,
): string {
  let d = description.trim();
  if ([...d].length >= min) return d;
  if (!d.endsWith(pad.trim()) && !d.includes(pad.trim())) {
    d = `${d}${pad}`;
  }
  return d;
}

export function buildPageMetadata(input: BuildPageMetaInput): Metadata {
  const path = input.path.trim() || "/";
  const canonical = absoluteUrl(path);
  const images = (input.images ?? [])
    .map((u) => toAbsoluteImage(u))
    .filter(Boolean);
  const robots = input.noIndex
    ? { index: false as const, follow: false as const }
    : { index: true as const, follow: true as const };

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords?.length ? input.keywords : undefined,
    alternates: { canonical },
    robots,
    openGraph: {
      title: input.title,
      description: input.description,
      url: canonical,
      siteName: input.siteName,
      locale: "fa_IR",
      type: "website",
      ...(images.length ? { images: images.map((url) => ({ url })) } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      ...(images.length ? { images } : {}),
    },
  };
}

/** Root public layout defaults: metadataBase + optional console verification. */
export function publicLayoutMetadataBase(): Pick<
  Metadata,
  "metadataBase" | "verification" | "robots"
> {
  const google = process.env.GOOGLE_SITE_VERIFICATION?.trim();
  const bing = process.env.BING_SITE_VERIFICATION?.trim();

  return {
    metadataBase: new URL(PUBLIC_SITE_ORIGIN),
    robots: { index: true, follow: true },
    verification: {
      ...(google ? { google } : {}),
      ...(bing ? { other: { "msvalidate.01": bing } } : {}),
    },
  };
}

export const NOINDEX_ROBOTS = {
  index: false,
  follow: false,
} as const;
