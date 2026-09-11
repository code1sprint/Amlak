"use client";

import * as React from "react";
import { motion } from "framer-motion";

import { SectionHeading, CTAButton } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { PropertyCard } from "@/components/landing/mockup/property-card";
import { FEATURED_PROPERTIES } from "@/components/landing/data/content";

const FILTERS = [
  { id: "all", label: "همه" },
  { id: "buy", label: "فروش" },
  { id: "rent", label: "اجاره" },
] as const;

type FilterId = (typeof FILTERS)[number]["id"];

export function FeaturedPropertiesSection() {
  const [filter, setFilter] = React.useState<FilterId>("all");

  const items = React.useMemo(() => {
    if (filter === "all") return FEATURED_PROPERTIES;
    const status = filter === "buy" ? "فروش" : "اجاره";
    return FEATURED_PROPERTIES.filter((p) => p.status === status);
  }, [filter]);

  return (
    <section id="featured" className="relative overflow-hidden py-24 sm:py-32">
      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="flex flex-col items-center gap-6 lg:flex-row lg:items-end lg:justify-between">
            <SectionHeading
              align="start"
              eyebrow="املاک ویژه"
              eyebrowAccent="var(--chart-amber)"
              title={
                <>
                  انتخاب‌های{" "}
                  <span className="text-gradient-accent [--accent:var(--chart-amber)]">برگزیده</span> برای شما
                </>
              }
              description="هر ملک توسط کارشناسان املاک پالیز تأیید شده است؛ از املاک لوکس تا فرصت‌های سرمایه‌گذاری."
              className="max-w-2xl"
            />

            {/* filter tabs */}
            <div className="flex shrink-0 gap-1 rounded-xl border border-border/60 bg-card p-1">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className="relative rounded-lg px-4 py-1.5 text-sm font-medium transition-colors"
                  style={{ color: filter === f.id ? "var(--primary-foreground)" : "var(--muted-foreground)" }}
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

        <StaggerGroup className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" stagger={0.07}>
          {items.map((p, i) => (
            <StaggerItem key={p.id} className="h-full">
              <PropertyCard property={p} priority={i < 3} className="h-full" />
            </StaggerItem>
          ))}
        </StaggerGroup>

        <Reveal delay={0.1} className="mt-10 flex justify-center">
          <CTAButton href="#categories" variant="outline">
            مشاهدهٔ همهٔ املاک
          </CTAButton>
        </Reveal>
      </div>
    </section>
  );
}
