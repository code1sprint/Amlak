import type { Metadata } from "next";

import { PropertyDetailView } from "@/components/landing/property-detail-view";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import type { LandingContent } from "@/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8080";

async function fetchLanding(): Promise<LandingContent | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/landing`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return (await res.json()) as LandingContent;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const landing = await fetchLanding();
  const property = landing?.featured?.items?.find(
    (item) => item.id === decodeURIComponent(id),
  );
  const title = property
    ? `${property.title} | ${DEFAULT_AGENCY.name}`
    : `جزئیات ملک | ${DEFAULT_AGENCY.name}`;
  const description = property
    ? `${property.type} ${property.status} در ${property.place} — ${property.price}`
    : DEFAULT_AGENCY.tagline;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: property?.img ? [{ url: property.img }] : undefined,
    },
  };
}

/**
 * Public landing listing detail — manager-selected featured files only.
 */
export default async function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PropertyDetailView listingId={id} />;
}
