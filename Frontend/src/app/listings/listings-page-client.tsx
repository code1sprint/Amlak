"use client";

/**
 * Public landing listings — only properties selected by managers
 * for the featured section, filtered by smart-search query params.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Search, SlidersHorizontal, X } from "lucide-react";

import { SmoothScroll } from "@/components/landing/effects/smooth-scroll";
import { ScrollProgress } from "@/components/landing/effects/ambient";
import { SiteNav } from "@/components/landing/site-nav";
import { SiteFooter } from "@/components/landing/sections/footer";
import { BackToTop } from "@/components/landing/back-to-top";
import { PropertyCard } from "@/components/landing/mockup/property-card";
import { Reveal } from "@/components/landing/motion/primitives";
import { LandingSearchForm } from "@/components/landing/landing-search-form";
import { useLandingContent } from "@/components/landing-content-provider";
import {
  buildLandingSearchQuery,
  filterLandingProperties,
  parseLandingSearchParams,
  summarizeLandingFilters,
  type LandingSearchParams,
} from "@/lib/landing-property-filter";
import { toFa } from "@/components/landing/data/content";
import { cn } from "@/lib/utils";
import type { LandingFeaturedProperty } from "@/types";

function ListingsResults({
  initialItems = [],
}: {
  initialItems?: LandingFeaturedProperty[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { content, loading } = useLandingContent();
  const [showFilters, setShowFilters] = React.useState(false);
  const filterPanelRef = React.useRef<HTMLDivElement>(null);

  const urlParams = React.useMemo(
    () => parseLandingSearchParams(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  // Local applied filters so «پاک کردن همه» updates results immediately
  // even if App Router soft-nav does not refresh searchParams.
  const [params, setParams] = React.useState<LandingSearchParams>(urlParams);
  const urlKey = React.useMemo(() => JSON.stringify(urlParams), [urlParams]);

  React.useEffect(() => {
    setParams(urlParams);
  }, [urlKey, urlParams]);

  // Prefer live CMS after hydrate; use server-fetched items for SSR / first paint.
  const source = React.useMemo(() => {
    if (!loading && content.featured?.items) return content.featured.items;
    if (initialItems.length) return initialItems;
    return content.featured?.items ?? [];
  }, [loading, content.featured?.items, initialItems]);
  const showSkeleton = loading && initialItems.length === 0;
  const results = React.useMemo(
    () => filterLandingProperties(source, params),
    [source, params],
  );
  const chips = React.useMemo(() => summarizeLandingFilters(params), [params]);

  function navigateWithParams(next: LandingSearchParams) {
    setParams(next);
    const q = buildLandingSearchQuery(next);
    router.replace(q ? `/listings${q}` : "/listings", { scroll: false });
  }

  function applyFilters(next: LandingSearchParams) {
    navigateWithParams(next);
    setShowFilters(false);
  }

  function clearFilters() {
    navigateWithParams({});
    setShowFilters(false);
  }

  function openFilters() {
    setShowFilters(true);
    requestAnimationFrame(() => {
      filterPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function removeChip(chip: string) {
    const next: LandingSearchParams = {
      ...params,
      facilities: [...(params.facilities ?? [])],
    };
    if (chip === "خرید" && next.tab === "buy") next.tab = undefined;
    else if (chip === "اجاره" && next.tab === "rent") next.tab = undefined;
    else if (chip === next.city) next.city = undefined;
    else if (chip === next.neighborhood) next.neighborhood = undefined;
    else if (chip === next.type) next.type = undefined;
    else if (chip === next.price) next.price = undefined;
    else if (chip === next.area) next.area = undefined;
    else if (chip === next.rooms) next.rooms = undefined;
    else if (next.facilities?.includes(chip)) {
      next.facilities = next.facilities.filter((f) => f !== chip);
    }
    navigateWithParams(next);
  }

  return (
    <section className="relative overflow-hidden pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/4 top-20 h-72 w-72 rounded-full bg-[var(--chart-blue)] opacity-10 blur-[120px]" />
        <div className="absolute left-1/3 bottom-0 h-72 w-72 rounded-full bg-[var(--chart-amber)] opacity-10 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-6xl px-4">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Search className="size-3.5 text-[var(--chart-blue)]" />
                نتایج جستجو در املاک ویژه سایت
              </p>
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {showSkeleton
                  ? "در حال بارگذاری…"
                  : `${toFa(results.length)} ملک یافت شد`}
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                فقط ملک‌هایی نمایش داده می‌شوند که مدیر ارشد در تنظیمات سایت برای نمایش در لندینگ انتخاب کرده است.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => (showFilters ? setShowFilters(false) : openFilters())}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors",
                  showFilters
                    ? "border-[var(--chart-blue)]/40 bg-[var(--chart-blue)]/10 text-[var(--chart-blue)]"
                    : "border-border/70 bg-card text-foreground hover:border-foreground/20",
                )}
              >
                <SlidersHorizontal className="size-3.5" />
                {showFilters ? "بستن فیلترها" : "تغییر فیلترها"}
              </button>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowRight className="size-3.5" />
                بازگشت به صفحه اصلی
              </Link>
            </div>
          </div>
        </Reveal>

        <div ref={filterPanelRef}>
          <AnimatePresence initial={false}>
            {showFilters ? (
              <motion.div
                key="listings-filters"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-6">
                  <LandingSearchForm
                    search={content.smartSearch}
                    initial={params}
                    includeAllTab
                    layoutId="listings-search-tab-pill"
                    onSubmit={applyFilters}
                  />
                </div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>

        {chips.length > 0 ? (
          <Reveal delay={0.05} className="mt-6">
            <div className="flex flex-wrap items-center gap-2">
              {chips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => removeChip(chip)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--chart-blue)]/30 bg-[var(--chart-blue)]/10 px-3 py-1 text-xs font-medium text-[var(--chart-blue)] transition-colors hover:bg-[var(--chart-blue)]/15"
                >
                  {chip}
                  <X className="size-3" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                پاک کردن همه
              </button>
            </div>
          </Reveal>
        ) : null}

        {showSkeleton ? (
          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="overflow-hidden rounded-2xl border border-border/60 bg-card"
              >
                <div className="aspect-[4/3] animate-pulse bg-muted/60" />
                <div className="space-y-2 p-4">
                  <div className="h-4 w-3/4 animate-pulse rounded bg-muted/50" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted/40" />
                </div>
              </div>
            ))}
          </div>
        ) : results.length === 0 ? (
          <Reveal delay={0.1} className="mt-16">
            <div className="mx-auto flex max-w-md flex-col items-center text-center">
              <div className="mb-4 flex size-14 items-center justify-center rounded-2xl border border-border/60 bg-muted/40">
                <Building2 className="size-6 text-muted-foreground" />
              </div>
              <h2 className="font-heading text-lg font-bold text-foreground">
                نتیجه‌ای یافت نشد
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {source.length === 0
                  ? "هنوز ملکی برای نمایش در لندینگ انتخاب نشده است."
                  : "با فیلترهای فعلی ملکی پیدا نشد. فیلترها را تغییر دهید یا همه نتایج را ببینید."}
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {chips.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="inline-flex items-center justify-center rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
                  >
                    نمایش همه املاک ویژه
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={openFilters}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border/70 bg-card px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:border-foreground/20"
                >
                  <SlidersHorizontal className="size-3.5" />
                  تغییر فیلترها
                </button>
              </div>
            </div>
          </Reveal>
        ) : (
          <div
            key={`listings-grid-${results.map((p) => p.id).join("|")}`}
            className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {results.map((p, i) => (
              <motion.div
                key={p.id || `listing-${i}`}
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
        )}
      </div>
    </section>
  );
}

export default function ListingsPageClient({
  initialItems = [],
}: {
  initialItems?: LandingFeaturedProperty[];
}) {
  return (
    <SmoothScroll>
      <ScrollProgress />
      <SiteNav />
      <main className="relative min-h-[70vh]">
        <React.Suspense
          fallback={
            <div className="flex items-center justify-center py-40 text-sm text-muted-foreground">
              در حال بارگذاری نتایج…
            </div>
          }
        >
          <ListingsResults initialItems={initialItems} />
        </React.Suspense>
      </main>
      <SiteFooter />
      <BackToTop />
    </SmoothScroll>
  );
}
