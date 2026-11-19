import type { Metadata } from "next";

import { LandingContentProvider } from "@/components/landing-content-provider";
import { LandingPageView } from "@/components/landing/landing-page-view";
import { JsonLd } from "@/components/seo/json-ld";
import { fetchAgencyForMetadata } from "@/lib/agency-icons";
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
  const seo = await fetchLandingSeo();
  const title = seo.title || DEFAULT_LANDING.seo.title;
  const description = seo.description || DEFAULT_LANDING.seo.description;
  const ogImage = seo.ogImage || DEFAULT_LANDING.seo.ogImage;

  return buildPageMetadata({
    title,
    description,
    path: "/",
    siteName: DEFAULT_AGENCY.name,
    keywords: seo.keywords?.length
      ? seo.keywords
      : DEFAULT_LANDING.seo.keywords,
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
  const landing = landingRaw
    ? mergeLandingWithDefaults(landingRaw)
    : DEFAULT_LANDING;
  const seo = landing.seo ?? DEFAULT_LANDING.seo;

  const faqNode =
    landing.visibility?.faq !== false
      ? buildFaqPage(landing.faq?.items ?? [])
      : null;

  const ld = graph(
    buildOrganizationNode(agency),
    buildWebSiteNode(agency),
    buildWebPageNode({
      url: "/",
      name: seo.title || DEFAULT_LANDING.seo.title,
      description: seo.description || DEFAULT_LANDING.seo.description,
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
