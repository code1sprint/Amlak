import type { MetadataRoute } from "next";

const PUBLIC_HOSTS = new Set(["amlakepaliz.ir", "www.amlakepaliz.ir"]);

const SHARED_ICONS: NonNullable<MetadataRoute.Manifest["icons"]> = [
  {
    src: "/icons/icon-192.png",
    sizes: "192x192",
    type: "image/png",
    purpose: "any",
  },
  {
    src: "/icons/icon-512.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "any",
  },
  {
    src: "/icons/icon-maskable-192.png",
    sizes: "192x192",
    type: "image/png",
    purpose: "maskable",
  },
  {
    src: "/icons/icon-maskable-512.png",
    sizes: "512x512",
    type: "image/png",
    purpose: "maskable",
  },
];

/** Extract lowercase hostname without port from Host / X-Forwarded-Host headers. */
export function extractHostname(hostHeader: string | null | undefined): string {
  const firstHop = (hostHeader ?? "").split(",")[0]?.trim() ?? "";
  if (!firstHop) return "";
  return firstHop.split(":")[0]?.toLowerCase() ?? "";
}

/** Resolve hostname preferring non-empty X-Forwarded-Host over Host. */
export function resolveRequestHostname(
  forwardedHost: string | null | undefined,
  host: string | null | undefined,
): string {
  const candidate = forwardedHost?.trim() || host?.trim() || "";
  return extractHostname(candidate);
}

/**
 * Build a host-aware Web App Manifest so the public site never triggers a
 * cross-origin 301 redirect on `start_url`, while the CRM host opens `/dashboard`.
 */
export function buildPwaManifest(options: {
  hostname: string;
  hasSeparateCrmOrigin: boolean;
  agency?: { name?: string; shortName?: string };
}): MetadataRoute.Manifest {
  const isPublicMarketingHost =
    options.hasSeparateCrmOrigin && PUBLIC_HOSTS.has(options.hostname);
  const agencyName = options.agency?.name?.trim() || "املاک پالیز";
  const agencyShortName = options.agency?.shortName?.trim() || agencyName || "پالیز";

  const base = {
    scope: "/",
    display: "standalone" as const,
    orientation: "any" as const,
    theme_color: "#480010",
    background_color: "#1C1214",
    lang: "fa",
    dir: "rtl" as const,
    icons: SHARED_ICONS,
  };

  if (isPublicMarketingHost) {
    return {
      ...base,
      id: "/",
      name: `${agencyName} | خرید، فروش و اجاره املاک`,
      short_name: agencyName,
      description: `جستجو و معرفی فایل‌های تأییدشده ${agencyName}`,
      start_url: "/",
      shortcuts: [
        {
          name: "فایل‌های ملک",
          short_name: "فایل‌ها",
          url: "/listings",
          icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
        },
        {
          name: `درباره ${agencyShortName}`,
          short_name: "درباره ما",
          url: "/about",
          icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
        },
      ],
    };
  }

  return {
    ...base,
    id: "/dashboard",
    name: `${agencyName} | پنل مدیریت و مشاورین`,
    short_name: agencyShortName,
    description: `سامانه هوشمند مدیریت املاک و معاملات ${agencyShortName}`,
    start_url: "/dashboard",
    shortcuts: [
      {
        name: "ثبت ملک جدید",
        short_name: "ملک جدید",
        url: "/properties/new",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "سرنخ‌ها",
        short_name: "سرنخ‌ها",
        url: "/leads",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "مشتریان",
        short_name: "مشتریان",
        url: "/customers",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
