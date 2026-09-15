"use client";

import * as React from "react";
import { motion } from "framer-motion";

import { SectionHeading, CTAButton } from "@/components/landing/ui/blocks";
import { Reveal } from "@/components/landing/motion/primitives";
import { PropertyCard } from "@/components/landing/mockup/property-card";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";

/** Max featured cards shown on the public landing; the rest live on /listings. */
const LANDING_FEATURED_VISIBLE = 9;

export function FeaturedPropertiesSection() {
  const { content } = useLandingContent();
  const featured = content.featured;
  const filters = featured.filters?.length
    ? featured.filters
    : [
        { id: "all", label: "همه" },
        { id: "buy", label: "فروش" },
        { id: "rent", label: "اجاره" },
      ];
  const [filter, setFilter] = React.useState(filters[0]?.id ?? "all");

  React.useEffect(() => {
    if (!filters.some((f) => f.id === filter)) {
      setFilter(filters[0]?.id ?? "all");
    }
  }, [filters, filter]);

  const { items, totalFiltered } = React.useMemo(() => {
    const all = featured.items ?? [];
    let filtered = all;
    if (filter !== "all") {
      const status = filter === "buy" ? "فروش" : filter === "rent" ? "اجاره" : "";
      if (status) filtered = all.filter((p) => p.status === status);
    }
    return {
      items: filtered.slice(0, LANDING_FEATURED_VISIBLE),
      totalFiltered: filtered.length,
    };
  }, [featured.items, filter]);

  return (
    <section id="featured" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              align="start"
              eyebrow={featured.eyebrow}
              eyebrowAccent="var(--chart-amber)"
              title={
              <HighlightTitle
                  title={featured.title}
                  highlight={featured.titleHighlight}
                  accent="var(--chart-amber)"
                />
              }
              description={featured.description}
              className="max-w-2xl"
            />

            <div className="flex shrink-0 gap-1 rounded-xl border border-border/60 bg-card p-1">
              {filters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className="relative rounded-lg px-4 py-1.5 text-sm font-medium transition-colors"
                  style={{
                    color:
                      filter === f.id
                        ? "var(--primary-foreground)"
                        : "var(--muted-foreground)",
                  }}
                >
                  {filter === f.id ? (
                    <motion.span
                      layoutId="featured-filter-pill"
                      className="absolute inset-0 rounded-lg bg-primary"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  ) : null}
                  <span className="relative z-10">{f.label}</span>
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <div
          key={`featured-grid-${filter}-${items.map((p) => p.id).join("|")}`}
          className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {items.map((p, i) => (
            <motion.div
              key={p.id || `featured-${i}`}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.35,
                delay: Math.min(i, 8) * 0.04,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="h-full"
            >
              <PropertyCard property={p} priority={i < 3} className="h-full" />
            </motion.div>
          ))}
        </div>

        {items.length === 0 ? (
          <p className="mt-12 text-center text-sm text-muted-foreground">
            هنوز ملک ویژه‌ای از فایل‌های ملکی انتخاب نشده است.
          </p>
        ) : null}

        {totalFiltered > 0 ? (
          <Reveal delay={0.1} className="mt-10 flex justify-center">
            <CTAButton href="/listings" variant="outline">
              {featured.ctaLabel || "مشاهدهٔ همهٔ املاک"}
            </CTAButton>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
