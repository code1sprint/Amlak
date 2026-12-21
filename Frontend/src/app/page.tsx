import type { Metadata } from "next";

import { LandingContentProvider } from "@/components/landing-content-provider";
import { LandingPageView } from "@/components/landing/landing-page-view";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { resolveAgencyPlaceholders } from "@/lib/agency-placeholders";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { DEFAULT_LANDING } from "@/lib/default-landing";
import { fetchLandingContent, fetchLandingSeo } from "@/lib/seo/landing-fetch";
import {
  buildFaqPage,
  buildOrganizationNode,
  buildWebPageNode,
  buildWebSiteNode,
  graph,
} from "@/lib/seo/jsonld";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { mergeLandingWithDefaults } from "@/services/landing-service";

export async function generateMetadata(): Promise<Metadata> {
  const [rawSeo, agency] = await Promise.all([
    fetchLandingSeo(),
    fetchAgencyForMetadata(),
  ]);
  const seo = resolveAgencyPlaceholders(rawSeo, agency);
  const defaultSeo = resolveAgencyPlaceholders(DEFAULT_LANDING.seo, agency);
  const title = seo.title || defaultSeo.title;
  const description = seo.description || defaultSeo.description;
  const ogImage = seo.ogImage || defaultSeo.ogImage;

  return buildPageMetadata({
    title,
    description,
    path: "/",
    siteName: agency.name || DEFAULT_AGENCY.name,
    keywords: seo.keywords?.length ? seo.keywords : defaultSeo.keywords,
    images: ogImage ? [ogImage] : undefined,
  });
}

/**
 * AMLAK — public real-estate platform landing page.
 */
export default async function Home() {
  const [landingRaw, agency] = await Promise.all([
    fetchLandingContent(),
    fetchAgencyForMetadata(),
  ]);
  const merged = landingRaw
    ? mergeLandingWithDefaults(landingRaw)
    : DEFAULT_LANDING;
  const landing = resolveAgencyPlaceholders(merged, agency);
  const defaultSeo = resolveAgencyPlaceholders(DEFAULT_LANDING.seo, agency);
  const seo = landing.seo ?? defaultSeo;

  const faqNode =
    landing.visibility?.faq !== false
      ? buildFaqPage(landing.faq?.items ?? [])
      : null;

  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/",
      name: seo.title || defaultSeo.title,
      description: seo.description || defaultSeo.description,
    }),
    faqNode,
  );

  return (
    <>
      <JsonLd data={ld} />
      <LandingContentProvider initialContent={landing}>
        <LandingPageView />
      </LandingContentProvider>
    </>
  );
}
