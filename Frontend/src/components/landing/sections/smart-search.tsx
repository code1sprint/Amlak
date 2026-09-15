"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Search, Sparkles } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { LandingSearchForm } from "@/components/landing/landing-search-form";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";
import { buildLandingSearchQuery } from "@/lib/landing-property-filter";

export function SmartSearchSection() {
  const router = useRouter();
  const { content } = useLandingContent();
  const search = content.smartSearch;
  const tabs = search.tabs?.length ? search.tabs : [{ id: "buy", label: "خرید" }];
  const [tabHint, setTabHint] = React.useState(tabs[0]?.id ?? "buy");

  function applyRecent(label: string) {
    const lower = label.toLowerCase();
    const nextTab = lower.includes("اجاره")
      ? "rent"
      : lower.includes("خرید")
        ? "buy"
        : tabHint;
    router.push(`/listings${buildLandingSearchQuery({ tab: nextTab })}`);
  }

  return (
    <section id="search" className="relative overflow-hidden py-24 sm:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/3 top-0 h-72 w-72 rounded-full bg-[var(--chart-blue)] opacity-10 blur-[120px]" />
        <div className="absolute left-1/4 bottom-0 h-72 w-72 rounded-full bg-[var(--chart-violet)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <SectionHeading
            eyebrow={search.eyebrow}
            eyebrowAccent="var(--chart-blue)"
            title={
              <HighlightTitle
                title={search.title}
                highlight={search.titleHighlight}
                accent="var(--chart-blue)"
              />
            }
            description={search.description}
          />
        </Reveal>

        <Reveal delay={0.1} className="mt-12">
          <LandingSearchForm
            search={search}
            layoutId="search-tab-pill"
            onSubmit={(params) => {
              if (params.tab) setTabHint(params.tab);
              router.push(`/listings${buildLandingSearchQuery(params)}`);
            }}
          />
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          <Reveal delay={0.1}>
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Clock className="size-4 text-muted-foreground" /> {search.recentLabel}
              </p>
              <div className="flex flex-wrap gap-2">
                {search.recentSearches.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => applyRecent(s)}
                    className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </Reveal>
          <Reveal delay={0.18}>
            <div className="rounded-2xl border border-border/60 bg-card p-5">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-foreground">
                <Sparkles className="size-4 text-[var(--chart-amber)]" /> جستجوهای پرطرفدار
              </p>
              <StaggerGroup className="flex flex-wrap gap-2" stagger={0.05}>
                {content.hero.popularSearches.map((s) => (
                  <StaggerItem key={s}>
                    <button
                      type="button"
                      onClick={() => applyRecent(s)}
                      className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                    >
                      <Search className="size-3" /> {s}
                    </button>
                  </StaggerItem>
                ))}
              </StaggerGroup>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
