/**
 * Build Next.js metadata icons from agency logo / favicon URLs.
 * Tab icons follow prefers-color-scheme: light mark on dark chrome, dark mark on light.
 */

import type { Metadata } from "next";

import type { AgencyProfile } from "@/types";
import { DEFAULT_AGENCY } from "@/lib/default-agency";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

const MEDIA_LIGHT = "(prefers-color-scheme: light)";
const MEDIA_DARK = "(prefers-color-scheme: dark)";

/** Prefer browser-tab formats; migrate legacy WebP/PNG public defaults to ICO. */
export function browserFavicon32Url(faviconUrl: string): string {
  let url = faviconUrl;
  if (url.includes("favicon-32.webp")) {
    url = url.replace("favicon-32.webp", "favicon-32.png");
  }
  // Public default assets are ICO (not uploaded storage keys).
  if (/^\/favicon(?:-(?:dark|light))?-\d+\.png(?:\?|$)/.test(url)) {
    url = url.replace(/\.png(?=\?|$)/, ".ico");
  }
  return url;
}

/** Derive favicon-16 path from stored 32px upload path when present. */
export function favicon16From32(faviconUrl: string): string {
  const base = browserFavicon32Url(faviconUrl);
  if (base.includes("favicon-32.ico")) {
    return base.replace("favicon-32.ico", "favicon-16.ico");
  }
  if (base.includes("favicon-32.png")) {
    return base.replace("favicon-32.png", "favicon-16.png");
  }
  if (base.includes("favicon-32.webp")) {
    return base.replace("favicon-32.webp", "favicon-16.webp");
  }
  return base;
}

/** Same-origin href for favicon link tags (uploads are proxied via Next rewrites). */
export function faviconMime(path: string): string | undefined {
  if (path.includes(".svg")) return "image/svg+xml";
  if (path.includes(".webp")) return "image/webp";
  if (path.includes(".ico")) return "image/x-icon";
  if (path.includes(".png")) return "image/png";
  return undefined;
}

export function faviconLinkHref(path: string, cacheKey?: string): string {
  const trimmed = path.trim();
  let url: string;
  if (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:")
  ) {
    url = trimmed;
  } else {
    url = trimmed;
  }
  if (cacheKey) {
    const sep = url.includes("?") ? "&" : "?";
    url = `${url}${sep}v=${encodeURIComponent(cacheKey)}`;
  }
  return url;
}

function toAbsoluteIconUrl(path: string, cacheKey?: string): string {
  return faviconLinkHref(path, cacheKey);
}

function isDefaultLogo(url: string, tone: "light" | "dark"): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (tone === "light") {
    return (
      trimmed === DEFAULT_AGENCY.logoLightUrl ||
      trimmed.endsWith("/images/light.png")
    );
  }
  return (
    trimmed === DEFAULT_AGENCY.logoDarkUrl ||
    trimmed.endsWith("/images/dark.png")
  );
}

/** True when faviconUrl is a bundled default (not an agency upload). */
export function isDefaultFavicon(url: string | undefined): boolean {
  const trimmed = (url ?? "").trim();
  if (!trimmed) return true;
  if (
    trimmed === DEFAULT_AGENCY.faviconUrl ||
    trimmed === "/favicon.svg" ||
    trimmed === "/favicon-dark-32.png" ||
    trimmed === "/favicon-32.png" ||
    trimmed === "/favicon.ico"
  ) {
    return true;
  }
  // Bundled public assets: /favicon-16.ico, /favicon-dark-32.png, …
  return /^\/favicon(?:-(?:dark|light))?-\d+\.(ico|png)$/.test(trimmed);
}

/**
 * Resolve 16×16 / 32×32 URLs for a brand tone.
 * Default Paliz artwork uses pre-sized public favicons; custom logos use the logo URL
 * only when no custom favicon upload exists.
 */
export function themeFaviconPair(
  logoUrl: string | undefined,
  tone: "light" | "dark",
): { icon16: string; icon32: string } {
  const fallback =
    tone === "light" ? DEFAULT_AGENCY.logoLightUrl : DEFAULT_AGENCY.logoDarkUrl;
  const raw = (logoUrl?.trim() || fallback).trim();

  if (isDefaultLogo(raw, tone)) {
    return {
      icon16: `/favicon-${tone}-16.ico`,
      icon32: `/favicon-${tone}-32.ico`,
    };
  }

  return { icon16: raw, icon32: raw };
}

export type ThemeFaviconLinks = {
  /** White / light mark — use when browser chrome is dark. */
  forDarkChrome: { icon16: string; icon32: string; type?: string };
  /** Black / dark mark — use when browser chrome is light. */
  forLightChrome: { icon16: string; icon32: string; type?: string };
  apple: { href: string; type?: string };
};

/** Map removed / renamed legacy public paths to current defaults. */
export function sanitizeAgencyIconUrls<
  T extends Pick<AgencyProfile, "faviconUrl" | "faviconAppleUrl">,
>(agency: T): T {
  const legacy = "/favicon.svg";
  let faviconUrl = agency.faviconUrl?.trim() || "";
  if (
    !faviconUrl ||
    faviconUrl === legacy ||
    faviconUrl === "/favicon-dark-32.png" ||
    faviconUrl === "/favicon-32.png"
  ) {
    faviconUrl = DEFAULT_AGENCY.faviconUrl;
  } else if (/^\/favicon(?:-(?:dark|light))?-\d+\.png$/.test(faviconUrl)) {
    faviconUrl = faviconUrl.replace(/\.png$/, ".ico");
  }
  const faviconAppleUrl =
    !agency.faviconAppleUrl?.trim() ||
    agency.faviconAppleUrl.trim() === legacy
      ? DEFAULT_AGENCY.faviconAppleUrl
      : agency.faviconAppleUrl;
  return { ...agency, faviconUrl, faviconAppleUrl };
}

function iconPairFromUrls(
  icon16: string,
  icon32: string,
  cacheKey?: string,
): { icon16: string; icon32: string; type?: string } {
  return {
    icon16: toAbsoluteIconUrl(icon16, cacheKey),
    icon32: toAbsoluteIconUrl(icon32, cacheKey),
    type: faviconMime(icon32),
  };
}

/** Build favicon hrefs — custom upload wins; otherwise theme pairs from logos/defaults. */
export function resolveThemeFavicons(
  agency: Pick<
    AgencyProfile,
    | "faviconUrl"
    | "faviconAppleUrl"
    | "logoLightUrl"
    | "logoDarkUrl"
    | "updatedAt"
  >,
): ThemeFaviconLinks {
  agency = sanitizeAgencyIconUrls(agency);
  const cacheKey = agency.updatedAt || undefined;

  // Uploaded favicon (e.g. /uploads/agency/favicon-32.png) drives the browser tab.
  if (!isDefaultFavicon(agency.faviconUrl)) {
    const icon32 = browserFavicon32Url(agency.faviconUrl);
    const icon16 = favicon16From32(agency.faviconUrl);
    const pair = iconPairFromUrls(icon16, icon32, cacheKey);
    const rawApple =
      agency.faviconAppleUrl?.trim() ||
      agency.faviconUrl.trim() ||
      DEFAULT_AGENCY.faviconAppleUrl;
    return {
      forDarkChrome: pair,
      forLightChrome: pair,
      apple: {
        href: toAbsoluteIconUrl(rawApple, cacheKey),
        type: faviconMime(rawApple),
      },
    };
  }

  const lightPair = themeFaviconPair(agency.logoLightUrl, "light");
  const darkPair = themeFaviconPair(agency.logoDarkUrl, "dark");

  const rawApple =
    agency.faviconAppleUrl?.trim() ||
    agency.faviconUrl?.trim() ||
    DEFAULT_AGENCY.faviconAppleUrl;

  return {
    forDarkChrome: iconPairFromUrls(
      lightPair.icon16,
      lightPair.icon32,
      cacheKey,
    ),
    forLightChrome: iconPairFromUrls(
      darkPair.icon16,
      darkPair.icon32,
      cacheKey,
    ),
    apple: {
      href: toAbsoluteIconUrl(browserFavicon32Url(rawApple), cacheKey),
      type: faviconMime(rawApple),
    },
  };
}

export function agencyIconMetadata(
  agency: Pick<
    AgencyProfile,
    | "faviconUrl"
    | "faviconAppleUrl"
    | "logoLightUrl"
    | "logoDarkUrl"
    | "updatedAt"
  >,
): NonNullable<Metadata["icons"]> {
  const { forDarkChrome, forLightChrome, apple } = resolveThemeFavicons(agency);

  return {
    icon: [
      // Light browser chrome → dark (black) mark
      {
        url: forLightChrome.icon16,
        sizes: "16x16",
        type: forLightChrome.type,
        media: MEDIA_LIGHT,
      },
      {
        url: forLightChrome.icon32,
        sizes: "32x32",
        type: forLightChrome.type,
        media: MEDIA_LIGHT,
      },
      // Dark browser chrome → light (white) mark
      {
        url: forDarkChrome.icon16,
        sizes: "16x16",
        type: forDarkChrome.type,
        media: MEDIA_DARK,
      },
      {
        url: forDarkChrome.icon32,
        sizes: "32x32",
        type: forDarkChrome.type,
        media: MEDIA_DARK,
      },
    ],
    apple: [
      {
        url: apple.href,
        sizes: "180x180",
        type: apple.type ?? "image/png",
      },
    ],
  };
}

export { MEDIA_LIGHT, MEDIA_DARK };

export async function fetchAgencyForMetadata(): Promise<AgencyProfile> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/agency`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return DEFAULT_AGENCY;
    const data = (await res.json()) as AgencyProfile;
    return sanitizeAgencyIconUrls({
      ...DEFAULT_AGENCY,
      ...data,
      logoLightUrl: data.logoLightUrl || DEFAULT_AGENCY.logoLightUrl,
      logoDarkUrl: data.logoDarkUrl || DEFAULT_AGENCY.logoDarkUrl,
      faviconUrl: data.faviconUrl || DEFAULT_AGENCY.faviconUrl,
      faviconAppleUrl: data.faviconAppleUrl || DEFAULT_AGENCY.faviconAppleUrl,
    });
  } catch {
    return DEFAULT_AGENCY;
  }
}
