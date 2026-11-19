import type { Metadata } from "next";

import ListingsPageClient from "./listings-page-client";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { fetchLandingContent } from "@/lib/seo/landing-fetch";
import {
  buildOrganizationNode,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

const LISTINGS_DESCRIPTION =
  "فهرست فایل‌های ویژهٔ منتشرشده روی سایت آژانس املاک پالیز؛ خرید، فروش، رهن و اجاره با جزئیات عمومی کارت — فیلترها فقط برای تجربهٔ کاربری هستند.";

export async function generateMetadata(): Promise<Metadata> {
  return buildPageMetadata({
    title: `املاک ویژه | ${DEFAULT_AGENCY.name}`,
    description: LISTINGS_DESCRIPTION,
    path: "/listings",
    siteName: DEFAULT_AGENCY.name,
  });
}

/**
 * Public listings index — server metadata + SSR-seeded featured items for bots.
 */
export default async function ListingsPage() {
  const [landing, agency] = await Promise.all([
    fetchLandingContent(),
    fetchAgencyForMetadata(),
  ]);
  const initialItems = landing?.featured?.items ?? [];

  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/listings",
      name: `املاک ویژه | ${agency.name}`,
      description: LISTINGS_DESCRIPTION,
    }),
  );

  return (
    <>
      <JsonLd data={ld} />
      <ListingsPageClient initialItems={initialItems} />
    </>
  );
}
