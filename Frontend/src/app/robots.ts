import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { PUBLIC_SITE_ORIGIN } from "@/lib/seo/metadata";

const CRM_HOSTS = new Set([
  "crm.amlakepaliz.ir",
  "api.amlakepaliz.ir",
]);

const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ClaudeBot",
  "PerplexityBot",
  "Google-Extended",
  "CCBot",
] as const;

/** CRM / private surfaces — never invite indexing on the marketing host. */
const DISALLOW_PUBLIC = [
  "/dashboard",
  "/properties",
  "/customers",
  "/deals",
  "/leads",
  "/users",
  "/settings",
  "/permissions",
  "/reports",
  "/follow-ups",
  "/archive",
  "/trash",
  "/support",
  "/map",
  "/search",
  "/admin",
  "/notifications",
  "/assistant",
  "/chat",
  "/marketing",
  "/live-location",
  "/activity-log",
  "/api",
  "/tv",
  "/offline",
  "/login",
] as const;

function hostFromHeaders(headerList: Headers): string {
  const raw =
    headerList.get("x-forwarded-host") ?? headerList.get("host") ?? "";
  return raw.split(":")[0]?.toLowerCase() ?? "";
}

/**
 * Host-aware robots:
 * - crm./api. → Disallow: /
 * - amlakepaliz.ir → allow marketing; disallow CRM/private; AI crawlers allowed
 *   on the same public rules (default policy = allow).
 */
export default async function robots(): Promise<MetadataRoute.Robots> {
  const headerList = await headers();
  const hostname = hostFromHeaders(headerList);

  if (CRM_HOSTS.has(hostname) || hostname.startsWith("crm.")) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const blockAi = process.env.AI_CRAWLERS?.trim().toLowerCase() === "block";
  const publicRule = {
    allow: "/" as const,
    disallow: [...DISALLOW_PUBLIC],
  };

  const rules: MetadataRoute.Robots["rules"] = [
    {
      userAgent: "*",
      ...publicRule,
    },
    ...AI_CRAWLERS.map((userAgent) =>
      blockAi
        ? { userAgent, disallow: "/" as const }
        : { userAgent, ...publicRule },
    ),
  ];

  return {
    rules,
    sitemap: `${PUBLIC_SITE_ORIGIN}/sitemap.xml`,
  };
}
