/**
 * AMLAK CRM — Landing CMS Service (real API)
 * Public GET for landing page; authenticated mutations for settings.
 */

import type { LandingContent, LandingNavLink, UpdateLandingInput } from "@/types";
import { DEFAULT_LANDING } from "@/lib/default-landing";
import { normalizeFeaturedListings } from "@/lib/landing-public-overlay";
import { apiRequest, apiUpload } from "@/services/http-client";

/** Ensure About appears in the public navbar for older CMS payloads. */
function ensureAboutNavLink(links: LandingNavLink[]): LandingNavLink[] {
  const hasAbout = links.some(
    (l) =>
      (l.href || "").trim() === "/about" ||
      (l.label || "").includes("درباره"),
  );
  if (hasAbout) return links;
  const about: LandingNavLink = {
    label: "درباره ما",
    href: "/about",
    section: "",
  };
  const faqIdx = links.findIndex(
    (l) => (l.href || "").trim() === "#faq" || l.section === "faq",
  );
  if (faqIdx < 0) return [...links, about];
  return [...links.slice(0, faqIdx), about, ...links.slice(faqIdx)];
}

/** Fetch landing CMS payload (public — no auth required). */
export async function getLanding(opts?: {
  raw?: boolean;
}): Promise<LandingContent> {
  const path = opts?.raw ? "/api/v1/landing?raw=1" : "/api/v1/landing";
  return apiRequest<LandingContent>(path, { auth: false });
}

/** Update landing CMS (requires SETTINGS.UPDATE). */
export async function updateLanding(
  data: UpdateLandingInput,
): Promise<LandingContent> {
  return apiRequest<LandingContent>("/api/v1/landing", {
    method: "PUT",
    body: data,
  });
}

/** Upload landing media (multipart field: file). Returns public URL. */
export async function uploadLandingMedia(
  file: Blob,
  kind:
    | "hero"
    | "agent"
    | "blog"
    | "og"
    | "featured"
    | "general" = "general",
  filename = "image.webp",
  mediaId?: string,
): Promise<{ url: string }> {
  const form = new FormData();
  form.append("file", file, filename);
  form.append("kind", kind);
  if (mediaId) {
    form.append("id", mediaId);
  }
  return apiUpload<{ url: string }>("/api/v1/landing/media", form);
}

function pickArray<T>(incoming: T[] | null | undefined, fallback: T[]): T[] {
  return Array.isArray(incoming) ? incoming : fallback;
}

/** Merge API payload with defaults so older documents still work. */
export function mergeLandingWithDefaults(
  data: Partial<LandingContent> | null | undefined,
): LandingContent {
  const base = structuredClone(DEFAULT_LANDING);
  if (!data) return base;
  const navLinks = ensureAboutNavLink(
    (Array.isArray(data.navLinks) && data.navLinks.length ? data.navLinks : base.navLinks).filter(
      (l) =>
        l.section !== "map" &&
        l.href !== "#map" &&
        l.section !== "blog" &&
        l.href !== "#blog",
    ),
  );
  const footer = {
    ...base.footer,
    ...data.footer,
    columns: pickArray(data.footer?.columns, base.footer.columns).map((col) => ({
      ...col,
      links: pickArray(col.links, []).filter(
        (l) => l.href !== "#map" && l.href !== "#blog",
      ),
    })),
  };
  const hero = migrateHeroPlaceholderImages({
    ...base.hero,
    ...data.hero,
    popularSearches: pickArray(data.hero?.popularSearches, base.hero.popularSearches),
    stats: pickArray(data.hero?.stats, base.hero.stats),
    floatingCards: pickArray(data.hero?.floatingCards, base.hero.floatingCards),
  }, base.hero);
  const seo = {
    ...base.seo,
    ...data.seo,
    keywords: pickArray(data.seo?.keywords, base.seo.keywords),
  };
  if (
    !seo.ogImage?.trim() ||
    seo.ogImage.includes("picsum.photos/seed/amlak-hero-skyline")
  ) {
    seo.ogImage = base.seo.ogImage;
  }
  const featuredListings = normalizeFeaturedListings(
    data.featured?.listings,
    data.featured?.propertyIds,
  );
  return {
    ...base,
    ...data,
    seo,
    navLinks,
    visibility: {
      ...base.visibility,
      ...data.visibility,
      map: false,
      blog: false,
      // No public mobile-app section until real store links exist (SEO/GEO).
      mobile: false,
    },
    hero,
    trustedBy: {
      ...base.trustedBy,
      ...data.trustedBy,
      partners: pickArray(data.trustedBy?.partners, base.trustedBy.partners),
    },
    smartSearch: {
      ...base.smartSearch,
      ...data.smartSearch,
      tabs: pickArray(data.smartSearch?.tabs, base.smartSearch.tabs),
      fields: pickArray(data.smartSearch?.fields, base.smartSearch.fields).map((f) => ({
        ...f,
        options: pickArray(f.options, []),
      })),
      facilities: pickArray(data.smartSearch?.facilities, base.smartSearch.facilities),
      recentSearches: pickArray(data.smartSearch?.recentSearches, base.smartSearch.recentSearches),
    },
    featured: {
      ...base.featured,
      ...data.featured,
      listings: featuredListings,
      propertyIds: featuredListings.map((l) => l.propertyId),
      items: pickArray(data.featured?.items, base.featured.items),
      filters: Array.isArray(data.featured?.filters) && data.featured.filters.length
        ? data.featured.filters
        : base.featured.filters,
    },
    map: base.map,
    categories: {
      ...base.categories,
      ...data.categories,
      items: pickArray(data.categories?.items, base.categories.items),
    },
    why: {
      ...base.why,
      ...data.why,
      items: pickArray(data.why?.items, base.why.items),
      secondary: pickArray(data.why?.secondary, base.why.secondary),
    },
    workflow: {
      ...base.workflow,
      ...data.workflow,
      steps: pickArray(data.workflow?.steps, base.workflow.steps),
    },
    analytics: {
      ...base.analytics,
      ...data.analytics,
      stats: pickArray(data.analytics?.stats, base.analytics.stats),
    },
    testimonials: {
      ...base.testimonials,
      ...data.testimonials,
      items: pickArray(data.testimonials?.items, base.testimonials.items),
    },
    agents: {
      ...base.agents,
      ...data.agents,
      userIds: pickArray(data.agents?.userIds, base.agents.userIds),
      items: pickArray(data.agents?.items, base.agents.items).map((a) => ({
        ...a,
        languages: pickArray(a.languages, []),
      })),
    },
    mobile: {
      ...base.mobile,
      ...data.mobile,
      features: pickArray(data.mobile?.features, base.mobile.features),
    },
    blog: {
      ...base.blog,
      ...data.blog,
      posts: pickArray(data.blog?.posts, base.blog.posts),
    },
    faq: {
      ...base.faq,
      ...data.faq,
      items: pickArray(data.faq?.items, base.faq.items).filter(
        (item) =>
          !/اپلیکیشن موبایل|اندروید و\s*iOS|App Store|Google Play/i.test(
            `${item.q} ${item.a}`,
          ),
      ),
    },
    cta: {
      ...base.cta,
      ...data.cta,
      cards: pickArray(data.cta?.cards, base.cta.cards),
    },
    footer,
    id: data.id ?? base.id,
    createdAt: data.createdAt ?? base.createdAt,
    updatedAt: data.updatedAt ?? base.updatedAt,
  };
}

/** Swap legacy picsum hero placeholders for local public Images assets. */
function migrateHeroPlaceholderImages(
  hero: LandingContent["hero"],
  defaults: LandingContent["hero"],
): LandingContent["hero"] {
  const backgroundImage =
    !hero.backgroundImage?.trim() ||
    hero.backgroundImage.includes("picsum.photos/seed/amlak-hero-skyline")
      ? defaults.backgroundImage
      : hero.backgroundImage;

  const sourceCards =
    hero.floatingCards?.length ? hero.floatingCards : defaults.floatingCards;

  const floatingCards = sourceCards.map((card, i) => {
    const img = card.img?.trim() ?? "";
    if (
      !img ||
      img.includes("picsum.photos/seed/amlak-hero-villa") ||
      img.includes("picsum.photos/seed/amlak-hero-apt")
    ) {
      return {
        ...card,
        img: defaults.floatingCards[i]?.img ?? card.img,
      };
    }
    return card;
  });

  return { ...hero, backgroundImage, floatingCards };
}
