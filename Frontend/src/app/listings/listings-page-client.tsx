"use client";

/**
 * Public landing listings — only properties selected by managers
 * for the featured section, filtered by smart-search query params.
 */

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, Building2, Search, SlidersHorizontal, X } from "lucide-react";

import { SmoothScroll } from "@/components/landing/effects/smooth-scroll";
import { SiteNav } from "@/components/landing/site-nav";
import { SiteFooter } from "@/components/landing/sections/footer";
import { BackToTop } from "@/components/landing/back-to-top";
import { PropertyCard } from "@/components/landing/mockup/property-card";
import { Reveal } from "@/components/landing/motion/primitives";
import { LandingSearchForm } from "@/components/landing/landing-search-form";
import { useLandingContent } from "@/components/landing-content-provider";
import { useAgency } from "@/components/agency-provider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useIsMobile } from "@/hooks/use-mobile";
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
  const { agency } = useAgency();
  const isMobile = useIsMobile();
  const [showFilters, setShowFilters] = React.useState(false);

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
  }

  const resultsGridClass =
    "mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3";

  function removeChip(chip: string) {
    const next: LandingSearchParams = {
      ...params,
      facilities: [...(params.facilities ?? [])],
    };
    if (chip === "خرید" && next.tab === "buy") next.tab = undefined;
    else if (chip === "اجاره" && next.tab === "rent") next.tab = undefined;
    else if (next.province && chip === `استان ${next.province}`) next.province = undefined;
    else if (chip === next.city) next.city = undefined;
    else if (chip === next.neighborhood) next.neighborhood = undefined;
    else if (chip === next.type) next.type = undefined;
    else if (chip === next.price) next.price = undefined;
    else if (chip === next.area) next.area = undefined;
    else if (chip === next.rooms) next.rooms = undefined;
    else if (chip === next.q) next.q = undefined;
    else if (next.facilities?.includes(chip)) {
      next.facilities = next.facilities.filter((f) => f !== chip);
    }
    navigateWithParams(next);
  }

  return (
    <section className="relative pb-24 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute right-1/4 top-20 h-40 w-40 rounded-full bg-[var(--chart-blue)] opacity-10 blur-3xl" />
        <div className="absolute left-1/3 bottom-0 h-40 w-40 rounded-full bg-[var(--chart-amber)] opacity-10 blur-3xl" />
      </div>

      <div className="mx-auto max-w-7xl px-4">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <Search className="size-3.5 text-[var(--chart-blue)]" />
                فایل‌های ویژهٔ {agency.name}
              </p>
              {/* Stable H1 for search/AI crawlers — count stays secondary. */}
              <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                املاک ویژه
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-7 text-muted-foreground">
                خرید، فروش، رهن و اجاره را در فهرست فایل‌های تأییدشده ببینید؛ با فیلتر شهر، محله، نوع ملک و بودجه نتایج را محدود کنید.
                {showSkeleton
                  ? ""
                  : ` هم‌اکنون ${toFa(results.length)} ملک در این فهرست است.`}{" "}
                برای آشنایی با آژانس به{" "}
                <Link
                  href="/about"
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  صفحه درباره ما
                </Link>{" "}
                سر بزنید.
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
                href="/about"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                درباره ما
              </Link>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowRight className="size-3.5" />
                صفحه اصلی
              </Link>
            </div>
          </div>
        </Reveal>

        <div
          className={cn(
            "mt-8",
            showFilters &&
              !isMobile &&
              "lg:grid lg:grid-cols-[17.5rem_minmax(0,1fr)] lg:items-start lg:gap-6",
          )}
        >
          {showFilters && !isMobile ? (
            <aside className="sticky top-28 hidden max-h-[calc(100vh-8rem)] overflow-y-auto lg:block">
              <LandingSearchForm
                search={content.smartSearch}
                initial={params}
                includeAllTab
                variant="sidebar"
                layoutId="listings-search-tab-pill"
                onSubmit={applyFilters}
              />
            </aside>
          ) : null}

          <div>
            {chips.length > 0 ? (
              <Reveal delay={0.05} className="mt-0">
                <div className="flex flex-wrap items-center gap-2">
                  {chips.map((chip, idx) => (
                    <button
                      key={`${idx}-${chip}`}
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
              <div className={resultsGridClass}>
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
                className={resultsGridClass}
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
        </div>
      </div>

      <Sheet open={showFilters && isMobile} onOpenChange={setShowFilters}>
        <SheetContent
          side="right"
          className="flex w-[88vw] max-w-sm flex-col gap-0 overflow-y-auto p-0"
        >
          <SheetHeader className="border-b border-border/60 p-4 pe-12">
            <SheetTitle>فیلتر املاک</SheetTitle>
            <SheetDescription>
              شهر، محله، نوع ملک و بودجه را تنظیم کنید.
            </SheetDescription>
          </SheetHeader>
          <div className="p-3">
            <LandingSearchForm
              search={content.smartSearch}
              initial={params}
              includeAllTab
              variant="sidebar"
              layoutId="listings-search-tab-pill-mobile"
              onSubmit={applyFilters}
            />
          </div>
        </SheetContent>
      </Sheet>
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
