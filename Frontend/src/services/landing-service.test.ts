import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createJiti } from "jiti";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jiti = createJiti(import.meta.url, {
  jsx: true,
  alias: {
    "@": path.resolve(__dirname, "../"),
  },
});

const { mergeLandingWithDefaults } = jiti("./landing-service.ts");

test("mergeLandingWithDefaults replaces null section arrays from Go API with safe arrays", () => {
  const payloadWithNullSlices = {
    seo: { title: "تست", description: "توضیح", keywords: null, ogImage: "" },
    navLinks: null,
    hero: {
      popularSearches: null,
      stats: null,
      floatingCards: null,
    },
    trustedBy: { label: "شرکا", partners: null },
    smartSearch: {
      tabs: null,
      fields: null,
      facilities: null,
      recentSearches: null,
    },
    featured: {
      filters: null,
      propertyIds: null,
      listings: null,
      items: null,
    },
    categories: { items: null },
    why: { items: null, secondary: null },
    workflow: { steps: null },
    analytics: { stats: null },
    testimonials: { items: null },
    agents: { userIds: null, items: null },
    mobile: { features: null },
    blog: { posts: null },
    faq: { items: null },
    cta: { cards: null },
    footer: { columns: null },
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const merged = mergeLandingWithDefaults(payloadWithNullSlices as any);

  assert.ok(Array.isArray(merged.seo.keywords));
  assert.ok(Array.isArray(merged.navLinks));
  assert.ok(Array.isArray(merged.hero.popularSearches));
  assert.ok(Array.isArray(merged.hero.stats));
  assert.ok(Array.isArray(merged.hero.floatingCards));
  assert.ok(Array.isArray(merged.trustedBy.partners));
  assert.ok(Array.isArray(merged.smartSearch.tabs));
  assert.ok(Array.isArray(merged.smartSearch.fields));
  assert.ok(Array.isArray(merged.smartSearch.facilities));
  assert.ok(Array.isArray(merged.smartSearch.recentSearches));
  assert.ok(Array.isArray(merged.featured.filters));
  assert.ok(Array.isArray(merged.featured.items));
  assert.ok(Array.isArray(merged.categories.items));
  assert.ok(Array.isArray(merged.why.items));
  assert.ok(Array.isArray(merged.why.secondary));
  assert.ok(Array.isArray(merged.workflow.steps));
  assert.ok(Array.isArray(merged.analytics.stats));
  assert.ok(Array.isArray(merged.testimonials.items));
  assert.ok(Array.isArray(merged.agents.userIds));
  assert.ok(Array.isArray(merged.agents.items));
  assert.ok(Array.isArray(merged.mobile.features));
  assert.ok(Array.isArray(merged.blog.posts));
  assert.ok(Array.isArray(merged.faq.items));
  assert.ok(Array.isArray(merged.cta.cards));
  assert.ok(Array.isArray(merged.footer.columns));
});

test("mergeLandingWithDefaults preserves explicit empty arrays when provided", () => {
  const merged = mergeLandingWithDefaults({
    trustedBy: { label: "شرکا", partners: [] },
  });

  assert.deepEqual(merged.trustedBy.partners, []);
});
