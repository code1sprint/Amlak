import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { buildPwaManifest, resolveRequestHostname } from "@/lib/pwa-manifest";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const headerList = await headers();
  const hostname = resolveRequestHostname(
    headerList.get("x-forwarded-host"),
    headerList.get("host"),
  );
  const hasSeparateCrmOrigin = Boolean(process.env.NEXT_PUBLIC_CRM_URL?.trim());

  return buildPwaManifest({ hostname, hasSeparateCrmOrigin });
}
