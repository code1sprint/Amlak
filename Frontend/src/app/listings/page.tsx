import type { Metadata } from "next";

import ListingsPageClient from "./listings-page-client";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { fetchLandingContent } from "@/lib/seo/landing-fetch";
import {
  buildBreadcrumbList,
  buildOrganizationNode,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import { buildPageMetadata, padDescription } from "@/lib/seo/metadata";

function listingsKeywords(agencyName: string): string[] {
  return [
    "املاک ویژه",
    agencyName,
    "خرید خانه",
    "اجاره آپارتمان",
    "رهن",
    "فروش ملک",
    "فایل ملکی",
  ];
}

function listingsDescription(agencyName: string): string {
  return padDescription(
    `فهرست فایل‌های ویژهٔ ${agencyName} برای خرید، فروش، رهن و اجاره؛ مشخصات عمومی هر ملک با امکان فیلتر شهر، محله، نوع و بودجه.`,
    ` — مشاهده و مقایسه در ${agencyName}`,
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const agency = await fetchAgencyForMetadata();
  const name = agency.name || DEFAULT_AGENCY.name;
  return buildPageMetadata({
    title: `املاک ویژه | ${name}`,
    description: listingsDescription(name),
    path: "/listings",
    siteName: name,
    keywords: listingsKeywords(name),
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
  const description = listingsDescription(agency.name);
  const crumbs = buildBreadcrumbList([
    { name: "خانه", item: "/" },
    { name: "املاک ویژه", item: "/listings" },
  ]);
  const breadcrumbId =
    crumbs && typeof crumbs["@id"] === "string" ? crumbs["@id"] : undefined;

  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/listings",
      name: `املاک ویژه | ${agency.name}`,
      description,
      breadcrumbId,
    }),
    crumbs,
  );

  return (
    <>
      <JsonLd data={ld} />
      <ListingsPageClient initialItems={initialItems} />
    </>
  );
}
