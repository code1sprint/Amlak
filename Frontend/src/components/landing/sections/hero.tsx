"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { Search, Sparkles, Star, MapPin, Building2 } from "lucide-react";

import { CTAButton, Eyebrow } from "@/components/landing/ui/blocks";
import { Reveal, Counter } from "@/components/landing/motion/primitives";
import { AuroraBackground, GridBackdrop } from "@/components/landing/effects/ambient";
import { MiniPropertyCard } from "@/components/landing/mockup/property-card";
import { useLandingContent } from "@/components/landing-content-provider";
import {
  buildLandingSearchQuery,
  parseSearchChipQuery,
  type LandingSearchParams,
} from "@/lib/landing-property-filter";
import { resolveMediaUrl } from "@/utils/media";

const AVATAR_COLORS = [
  "var(--brand-primary)",
  "var(--brand-secondary)",
  "var(--chart-amber)",
  "var(--chart-emerald)",
];

/** Compact hero search bar with Buy/Rent tabs. */
function HeroSearch() {
  const router = useRouter();
  const reduce = useReducedMotion();
  const { content } = useLandingContent();
  const hero = content.hero;
  const tabs = content.smartSearch.tabs?.length
    ? content.smartSearch.tabs
    : [
        { id: "buy", label: "خرید" },
        { id: "rent", label: "اجاره" },
      ];
  const [tab, setTab] = React.useState(tabs[0]?.id ?? "buy");
  const [place, setPlace] = React.useState("");
  const [typeQuery, setTypeQuery] = React.useState("");

  function goListings(extra?: LandingSearchParams) {
    if (extra) {
      const qs = buildLandingSearchQuery({ tab, ...extra });
      router.push(`/listings${qs}`);
      return;
    }
    const qs = buildLandingSearchQuery({
      tab,
      q: place.trim() || undefined,
      type: typeQuery.trim() || undefined,
    });
    router.push(`/listings${qs}`);
  }

  return (
    <div className="relative z-10 mx-auto mt-9 w-full max-w-3xl">
      <motion.div
        initial={reduce ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduce ? 0 : 0.5, delay: reduce ? 0 : 0.25, ease: [0.16, 1, 0.3, 1] }}
        className="overflow-hidden rounded-2xl border border-border/60 bg-card/80 shadow-xl shadow-black/5 backdrop-blur-xl"
      >
        <div className="flex items-center gap-1 border-b border-border/60 px-3 pt-3">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className="relative rounded-t-lg px-4 py-2 text-sm font-medium transition-colors"
              style={{ color: tab === t.id ? "var(--foreground)" : "var(--muted-foreground)" }}
            >
              {tab === t.id ? (
                <motion.span
                  layoutId={reduce ? undefined : "hero-search-tab"}
                  className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-primary"
                />
              ) : null}
              {t.label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            goListings();
          }}
          className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center"
        >
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5">
            <MapPin className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder={hero.searchPlaceholder1}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted/50 px-3 py-2.5">
            <Building2 className="size-4 shrink-0 text-muted-foreground" />
            <input
              type="text"
              value={typeQuery}
              onChange={(e) => setTypeQuery(e.target.value)}
              placeholder={hero.searchPlaceholder2}
              className="min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
          </label>
          <button
            type="submit"
            className="group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground shadow-sm transition-shadow hover:shadow-md"
          >
            <Search className="size-4" />
            {hero.searchButtonLabel}
          </button>
        </form>
      </motion.div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs text-muted-foreground">{hero.popularLabel}</span>
        {hero.popularSearches.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => goListings(parseSearchChipQuery(s, tab))}
            className="rounded-full border border-border/60 bg-card/50 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
          >
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

export function HeroSection() {
  const reduce = useReducedMotion();
  const { content } = useLandingContent();
  const hero = content.hero;
  const floating = hero.floatingCards ?? [];
  const backgroundSrc =
    resolveMediaUrl(hero.backgroundImage) ?? hero.backgroundImage;

  return (
    <section id="hero" className="relative overflow-hidden pt-32 pb-16 sm:pt-36 lg:pt-40">
      <AuroraBackground variant="hero" />
      <GridBackdrop />

      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-4xl text-center">
          <div className="flex justify-center">
            <Eyebrow accent="var(--chart-violet)">
              <Sparkles className="size-3" />
              {hero.eyebrow}
            </Eyebrow>
          </div>

          {/* Plain H1: visible in SSR for bots/GEO — motion must not start at opacity:0. */}
          <h1 className="mt-6 text-balance text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl md:text-6xl lg:text-7xl">
            {hero.titleLine1}
            <br />
            <span className="text-gradient-accent [--accent:var(--brand-secondary)]">{hero.titleHighlight}</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-pretty text-base leading-8 text-foreground/80 sm:text-lg dark:text-muted-foreground">
            {hero.subtitle}
          </p>

          <HeroSearch />

          <div className="mt-9 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
              <div className="flex -space-x-2 rtl:space-x-reverse">
                {AVATAR_COLORS.map((c, i) => (
                  <span
                    key={i}
                    className="flex size-8 items-center justify-center rounded-full border-2 border-background text-[10px] font-bold text-white"
                    style={{ background: c }}
                  >
                    {["ا", "م", "ل", "ک"][i]}
                  </span>
                ))}
              </div>
              <div className="flex flex-col items-center sm:items-start">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="size-3.5 fill-[var(--chart-amber)] text-[var(--chart-amber)]" />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">{hero.trustLabel}</p>
              </div>
            </div>
          </div>
        </div>

        <Reveal y={40} duration={0.7} delay={0.15} className="relative mt-14 sm:mt-16" amount={0.05}>
          <div className="relative mx-auto max-w-5xl">
            <div className="relative">
              <div
                aria-hidden
                className="absolute -inset-6 -z-10 rounded-[2rem] opacity-40 blur-3xl"
                style={{
                  background:
                    "radial-gradient(60% 60% at 50% 0%, color-mix(in oklab, var(--brand-secondary) 22%, transparent), transparent 70%)",
                }}
              />

              <div className="relative aspect-[16/9] overflow-hidden rounded-[1.5rem] border border-border/60 shadow-2xl shadow-black/20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={backgroundSrc}
                  alt=""
                  width={1600}
                  height={900}
                  fetchPriority="high"
                  decoding="async"
                  className="size-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-black/20" />

                <div className="absolute right-4 top-4 flex items-center gap-2 rounded-full bg-background/85 px-3 py-1.5 text-xs font-medium text-foreground backdrop-blur-md">
                  <span className="size-2 rounded-full bg-success" />
                  {hero.liveBadge}
                </div>

                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:justify-between sm:p-8">
                  <div className="text-white">
                    <p className="text-lg font-bold sm:text-xl">{hero.bannerTitle}</p>
                    <p className="text-xs text-white/80 sm:text-sm">{hero.bannerSubtitle}</p>
                  </div>
                  <CTAButton href={hero.bannerCtaHref || "#cta"} size="lg">
                    {hero.bannerCtaLabel}
                  </CTAButton>
                </div>
              </div>

              {floating[0] ? (
                <div className="absolute -right-3 top-10 z-20 hidden sm:block lg:-right-12">
                  <MiniPropertyCard property={floating[0]} />
                </div>
              ) : null}
              {floating[1] ? (
                <div className="absolute -left-3 bottom-16 z-20 hidden sm:block lg:-left-14">
                  <MiniPropertyCard property={floating[1]} />
                </div>
              ) : null}
            </div>
          </div>
        </Reveal>

        {hero.stats.length > 0 ? (
          <Reveal y={24} delay={0.1} className="mt-12">
            <div className="grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-card/60 p-4 backdrop-blur-md sm:gap-4 lg:grid-cols-4">
              {hero.stats.map((s) => (
                <div key={s.label} className="flex flex-col items-center gap-1 px-2 py-2 text-center">
                  <span className="flex items-center gap-1.5 font-heading text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                    <span className="size-1.5 rounded-full" style={{ background: s.color }} aria-hidden />
                    <Counter value={s.value} duration={reduce ? 0 : 1.4} />
                  </span>
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                </div>
              ))}
            </div>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
