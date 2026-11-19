import type { Metadata } from "next";

import { AboutPageView } from "@/components/landing/about-page-view";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import {
  buildOrganizationNode,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";

const ABOUT_DESCRIPTION =
  "با ماموریت، ارزش‌ها و تیم مشاوران املاک پالیز آشنا شوید. خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای در تهران و مسیر شفاف معامله.";

export const metadata: Metadata = buildPageMetadata({
  title: `درباره ما | ${DEFAULT_AGENCY.name}`,
  description: ABOUT_DESCRIPTION,
  path: "/about",
  siteName: DEFAULT_AGENCY.name,
});

/**
 * Public About Us page — brand story, values, team, and contact.
 */
export default async function AboutPage() {
  const agency = await fetchAgencyForMetadata();
  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/about",
      name: `درباره ما | ${agency.name}`,
      description: ABOUT_DESCRIPTION,
    }),
  );

  return (
    <>
      <JsonLd data={ld} />
      <AboutPageView />
    </>
  );
}
