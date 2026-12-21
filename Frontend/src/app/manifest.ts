import type { MetadataRoute } from "next";
import { headers } from "next/headers";

import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { buildPwaManifest, resolveRequestHostname } from "@/lib/pwa-manifest";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [headerList, agency] = await Promise.all([
    headers(),
    fetchAgencyForMetadata(),
  ]);
  const hostname = resolveRequestHostname(
    headerList.get("x-forwarded-host"),
    headerList.get("host"),
  );
  const hasSeparateCrmOrigin = Boolean(process.env.NEXT_PUBLIC_CRM_URL?.trim());

  return buildPwaManifest({
    hostname,
    hasSeparateCrmOrigin,
    agency: { name: agency.name, shortName: agency.shortName },
  });
}
