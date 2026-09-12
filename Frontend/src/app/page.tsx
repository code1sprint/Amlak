import type { Metadata } from "next";

import { LandingPageView } from "@/components/landing/landing-page-view";
import { DEFAULT_LANDING } from "@/lib/default-landing";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

async function fetchLandingSeo() {
  try {
    const res = await fetch(`${API_BASE}/api/v1/landing`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return DEFAULT_LANDING.seo;
    const data = (await res.json()) as { seo?: typeof DEFAULT_LANDING.seo };
    return data.seo ?? DEFAULT_LANDING.seo;
  } catch {
    return DEFAULT_LANDING.seo;
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const seo = await fetchLandingSeo();
  return {
    title: seo.title || DEFAULT_LANDING.seo.title,
    description: seo.description || DEFAULT_LANDING.seo.description,
    keywords: seo.keywords?.length ? seo.keywords : DEFAULT_LANDING.seo.keywords,
    openGraph: seo.ogImage
      ? {
          title: seo.title,
          description: seo.description,
          images: [{ url: seo.ogImage }],
        }
      : undefined,
  };
}

/**
 * AMLAK — public real-estate platform landing page.
 */
export default function Home() {
  return <LandingPageView />;
}
