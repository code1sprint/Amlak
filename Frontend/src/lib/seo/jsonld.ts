/**
 * Server-only JSON-LD builders for the public marketing site.
 * No AggregateRating, Article, CollectionPage, or SearchAction.
 */

import { z } from "zod";

import type {
  AgencyProfile,
  LandingFaqItem,
  LandingFeaturedProperty,
} from "@/types";
import {
  KNOWS_ABOUT,
  ORGANIZATION_ID,
  WEBSITE_ID,
  agencyEmail,
  agencyLogoUrl,
  agencySameAs,
  agencyTelephone,
} from "@/lib/seo/entity";
import { filterSafeFaqItems } from "@/lib/seo/faq-filter";
import { PUBLIC_SITE_ORIGIN, absoluteUrl } from "@/lib/seo/metadata";

export { filterSafeFaqItems, isSafeFaqForSchema } from "@/lib/seo/faq-filter";

export type JsonLdNode = Record<string, unknown>;

const BreadcrumbItemSchema = z.object({
  name: z.string().min(1),
  item: z.string().url().optional(),
});

export function buildOrganizationNode(
  agency: AgencyProfile,
  opts?: { description?: string },
): JsonLdNode {
  const telephone = agencyTelephone(agency);
  const email = agencyEmail(agency);
  const sameAs = agencySameAs(agency);
  const description = (opts?.description || agency.tagline || "").trim();

  const addressText = (agency.address || "").trim();
  const address = addressText
    ? {
        "@type": "PostalAddress",
        addressCountry: "IR",
        addressLocality: "تهران",
        streetAddress: addressText,
      }
    : undefined;

  const contactPoint =
    telephone || email
      ? {
          "@type": "ContactPoint",
          contactType: "customer service",
          availableLanguage: ["fa", "Persian"],
          ...(telephone ? { telephone } : {}),
          ...(email ? { email } : {}),
        }
      : undefined;

  return {
    "@type": ["RealEstateAgent", "Organization"],
    "@id": ORGANIZATION_ID,
    name: agency.name,
    ...(agency.shortName ? { alternateName: agency.shortName } : {}),
    url: PUBLIC_SITE_ORIGIN,
    ...(description ? { description } : {}),
    logo: {
      "@type": "ImageObject",
      url: agencyLogoUrl(agency),
    },
    image: agencyLogoUrl(agency),
    ...(telephone ? { telephone } : {}),
    ...(email ? { email } : {}),
    ...(address ? { address } : {}),
    ...(contactPoint ? { contactPoint } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    knowsAbout: [...KNOWS_ABOUT],
  };
}

export function buildWebSiteNode(agency: Pick<AgencyProfile, "name">): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: PUBLIC_SITE_ORIGIN,
    name: agency.name,
    inLanguage: "fa-IR",
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function buildWebPageNode(input: {
  url: string;
  name: string;
  description?: string;
  breadcrumbId?: string;
}): JsonLdNode {
  const url = absoluteUrl(
    input.url.startsWith("http") ? new URL(input.url).pathname : input.url,
  );
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: input.name,
    ...(input.description ? { description: input.description } : {}),
    inLanguage: "fa-IR",
    isPartOf: { "@id": WEBSITE_ID },
    about: { "@id": ORGANIZATION_ID },
    ...(input.breadcrumbId
      ? { breadcrumb: { "@id": input.breadcrumbId } }
      : {}),
  };
}

export function buildBreadcrumbList(
  items: { name: string; item?: string }[],
): JsonLdNode | null {
  const cleaned = items
    .map((it) => ({
      name: (it.name || "").trim(),
      item: it.item?.trim(),
    }))
    .filter((it) => it.name);
  if (cleaned.length < 2) return null;

  const parsed = z.array(BreadcrumbItemSchema).safeParse(
    cleaned.map((it) => ({
      name: it.name,
      item: it.item
        ? absoluteUrl(it.item.startsWith("http") ? new URL(it.item).pathname : it.item)
        : undefined,
    })),
  );
  if (!parsed.success) return null;

  const pageUrl = parsed.data[parsed.data.length - 1]?.item;
  const listId = pageUrl
    ? `${pageUrl}#breadcrumb`
    : `${PUBLIC_SITE_ORIGIN}/#breadcrumb`;

  return {
    "@type": "BreadcrumbList",
    "@id": listId,
    itemListElement: parsed.data.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      ...(it.item ? { item: it.item } : {}),
    })),
  };
}

export function buildFaqPage(items: LandingFaqItem[]): JsonLdNode | null {
  const safe = filterSafeFaqItems(items);
  if (!safe.length) return null;
  return {
    "@type": "FAQPage",
    mainEntity: safe.map((item) => ({
      "@type": "Question",
      name: item.q.trim(),
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a.trim(),
      },
    })),
  };
}

function absoluteMedia(url: string | undefined): string | undefined {
  const t = (url || "").trim();
  if (!t) return undefined;
  if (/^https?:\/\//i.test(t)) return t;
  return absoluteUrl(t.startsWith("/") ? t : `/${t}`);
}

/**
 * RealEstateListing for a public featured card.
 * Offer is omitted — UI prices are تومان strings; IRR conversion is unconfirmed (SENIOR_REVIEW).
 */
export function buildRealEstateListing(
  property: LandingFeaturedProperty,
  canonicalPath: string,
): JsonLdNode | null {
  const id = (property.id || "").trim();
  if (!id) return null;

  const url = absoluteUrl(canonicalPath);
  const images = [
    property.img,
    ...(property.images ?? []),
  ]
    .map(absoluteMedia)
    .filter((u): u is string => Boolean(u));

  const uniqueImages = [...new Set(images)];
  const place = (property.place || "").trim();
  const descParts = [
    property.type,
    property.status,
    place ? `در ${place}` : "",
    property.price ? `قیمت: ${property.price}` : "",
  ].filter(Boolean);

  const node: JsonLdNode = {
    "@type": "RealEstateListing",
    "@id": `${url}#listing`,
    url,
    name: property.title,
    description: descParts.join(" — "),
    inLanguage: "fa-IR",
    ...(uniqueImages.length === 1
      ? { image: uniqueImages[0] }
      : uniqueImages.length > 1
        ? { image: uniqueImages }
        : {}),
  };

  if (property.area > 0) {
    node.floorSize = {
      "@type": "QuantitativeValue",
      value: property.area,
      unitCode: "MTK",
    };
  }
  if (property.rooms > 0) {
    node.numberOfRooms = property.rooms;
  }

  if (place || property.city || property.district) {
    node.address = {
      "@type": "PostalAddress",
      addressCountry: "IR",
      ...(property.city || place
        ? { addressLocality: property.city || place }
        : {}),
      ...(property.district ? { addressRegion: property.district } : {}),
    };
  }

  return node;
}

/** Build @graph, dropping null/undefined nodes. */
export function graph(...nodes: Array<JsonLdNode | null | undefined>): {
  "@context": "https://schema.org";
  "@graph": JsonLdNode[];
} {
  return {
    "@context": "https://schema.org",
    "@graph": nodes.filter((n): n is JsonLdNode => Boolean(n)),
  };
}
