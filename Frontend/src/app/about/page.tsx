import type { Metadata } from "next";

import { AboutPageView } from "@/components/landing/about-page-view";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import {
  buildBreadcrumbList,
  buildOrganizationNode,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import { buildPageMetadata, padDescription } from "@/lib/seo/metadata";

function aboutKeywords(agencyName: string): string[] {
  return [
    agencyName,
    `درباره ${agencyName}`,
    "مشاور املاک",
    "خرید خانه",
    "فروش ملک",
    "رهن و اجاره",
    "سعادت آباد",
  ];
}

function aboutDescription(agency: {
  name: string;
  tagline?: string;
  address?: string;
}): string {
  const place = (agency.address || "").trim();
  const tagline =
    (agency.tagline || "").trim() ||
    "خرید، فروش و اجارهٔ املاک با استانداردی لوکس و حرفه‌ای";
  const name = agency.name || DEFAULT_AGENCY.name;
  const base = place
    ? `آشنایی با ${name}؛ ${tagline}. دفتر: ${place}. ماموریت، ارزش‌ها و مسیر شفاف معامله از جستجو تا کلید.`
    : `آشنایی با ${name}؛ ${tagline}. ماموریت، ارزش‌ها، تیم مشاوران و مسیر شفاف معامله از جستجو تا کلید.`;
  return padDescription(base, ` — ${name}`);
}

export async function generateMetadata(): Promise<Metadata> {
  const agency = await fetchAgencyForMetadata();
  const name = agency.name || DEFAULT_AGENCY.name;
  return buildPageMetadata({
    title: `درباره ما | ${name}`,
    description: aboutDescription(agency),
    path: "/about",
    siteName: name,
    keywords: aboutKeywords(name),
  });
}

/**
 * Public About Us page — brand story, values, team, and contact.
 */
export default async function AboutPage() {
  const agency = await fetchAgencyForMetadata();
  const description = aboutDescription(agency);
  const crumbs = buildBreadcrumbList([
    { name: "خانه", item: "/" },
    { name: "درباره ما", item: "/about" },
  ]);
  const breadcrumbId =
    crumbs && typeof crumbs["@id"] === "string" ? crumbs["@id"] : undefined;

  const ld = graph(
    buildOrganizationNode(agency, { description }),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/about",
      name: `درباره ما | ${agency.name}`,
      description,
      breadcrumbId,
    }),
    crumbs,
  );

  return (
    <>
      <JsonLd data={ld} />
      <AboutPageView />
    </>
  );
}
