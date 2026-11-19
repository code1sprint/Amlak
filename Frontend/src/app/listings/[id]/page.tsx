import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { PropertyDetailView } from "@/components/landing/property-detail-view";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import {
  fetchLandingContent,
  findFeaturedProperty,
} from "@/lib/seo/landing-fetch";
import {
  buildBreadcrumbList,
  buildOrganizationNode,
  buildRealEstateListing,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import {
  buildPageMetadata,
  padDescription,
  truncateTitle,
} from "@/lib/seo/metadata";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const landing = await fetchLandingContent();
  const property = findFeaturedProperty(landing, id);

  if (!property) {
    return {
      title: `ملک یافت نشد | ${DEFAULT_AGENCY.name}`,
      robots: { index: false, follow: false },
    };
  }

  const title = truncateTitle(`${property.title} | ${DEFAULT_AGENCY.name}`);
  const description = padDescription(
    `${property.type} ${property.status} در ${property.place} — ${property.price}`,
  );
  const image = property.img || property.images?.[0];

  return buildPageMetadata({
    title,
    description,
    path: `/listings/${encodeURIComponent(property.id)}`,
    siteName: DEFAULT_AGENCY.name,
    images: image ? [image] : undefined,
  });
}

/**
 * Public landing listing detail — manager-selected featured files only.
 * Unknown / unpublished publicId → real HTTP 404 (not soft-404).
 */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [landing, agency] = await Promise.all([
    fetchLandingContent(),
    fetchAgencyForMetadata(),
  ]);
  const property = findFeaturedProperty(landing, id);
  if (!property) {
    notFound();
  }

  const path = `/listings/${encodeURIComponent(property.id)}`;
  const description = padDescription(
    `${property.type} ${property.status} در ${property.place} — ${property.price}`,
  );
  const crumbs = buildBreadcrumbList([
    { name: "خانه", item: "/" },
    { name: "املاک ویژه", item: "/listings" },
    { name: property.type || property.title, item: path },
  ]);
  const breadcrumbId =
    crumbs && typeof crumbs["@id"] === "string" ? crumbs["@id"] : undefined;

  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: path,
      name: truncateTitle(`${property.title} | ${agency.name}`),
      description,
      breadcrumbId,
    }),
    crumbs,
    buildRealEstateListing(property, path),
  );

  return (
    <>
      <JsonLd data={ld} />
      <PropertyDetailView listingId={id} initialProperty={property} />
    </>
  );
}
