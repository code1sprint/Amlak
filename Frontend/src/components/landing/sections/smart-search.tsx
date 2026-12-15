"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Search, Sparkles } from "lucide-react";

import { SectionHeading } from "@/components/landing/ui/blocks";
import { Reveal, StaggerGroup, StaggerItem } from "@/components/landing/motion/primitives";
import { LandingSearchForm } from "@/components/landing/landing-search-form";
import { useLandingContent } from "@/components/landing-content-provider";
import { HighlightTitle } from "@/lib/landing-icons";
import {
  buildLandingSearchQuery,
  parseSearchChipQuery,
  summarizeLandingFilters,
  type LandingSearchParams,
} from "@/lib/landing-property-filter";

const RECENT_STORAGE_KEY = "amlak_landing_recent_searches";
const MAX_RECENT_ITEMS = 5;

type StoredRecentSearch = {
  label: string;
  params: LandingSearchParams;
};

const EMPTY_RECENT: StoredRecentSearch[] = [];
let cachedRaw: string | null = null;
let cachedParsed: StoredRecentSearch[] = EMPTY_RECENT;
const recentListeners = new Set<() => void>();

function readStoredRecent(): StoredRecentSearch[] {
  if (typeof window === "undefined") return EMPTY_RECENT;
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_RECENT;
      return EMPTY_RECENT;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      cachedParsed = EMPTY_RECENT;
      return EMPTY_RECENT;
    }
    cachedParsed = parsed.filter(
      (item): item is StoredRecentSearch =>
        Boolean(item && typeof item.label === "string" && item.params && typeof item.params === "object"),
    );
    return cachedParsed;
  } catch {
    return EMPTY_RECENT;
  }
}

function subscribeRecent(callback: () => void): () => void {
  recentListeners.add(callback);
  const onStorage = (e: StorageEvent) => {
    if (e.key === RECENT_STORAGE_KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    recentListeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function saveStoredRecent(params: LandingSearchParams): void {
  const chips = summarizeLandingFilters(params);
  if (chips.length === 0) return;
  const label = chips.join(" · ");
  const prev = readStoredRecent().filter((item) => item.label !== label);
  const next = [{ label, params }, ...prev].slice(0, MAX_RECENT_ITEMS);
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(RECENT_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    for (const listener of recentListeners) listener();
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

export function SmartSearchSection() {
  const router = useRouter();
  const { content } = useLandingContent();
  const search = content.smartSearch;
  const tabs = search.tabs?.length ? search.tabs : [{ id: "buy", label: "خرید" }];
  const [tabHint, setTabHint] = React.useState(tabs[0]?.id ?? "buy");
  const storedRecent = React.useSyncExternalStore(
    subscribeRecent,
    readStoredRecent,
    () => EMPTY_RECENT,
  );

  const recentItems: StoredRecentSearch[] = React.useMemo(() => {
    if (storedRecent.length > 0) return storedRecent;
    return search.recentSearches.map((label) => ({
      label,
      params: parseSearchChipQuery(label, tabHint),
    }));
  }, [storedRecent, search.recentSearches, tabHint]);

  function applyParams(params: LandingSearchParams) {
    if (params.tab) setTabHint(params.tab);
    router.push(`/listings${buildLandingSearchQuery(params)}`);
  }

  function applyChip(label: string) {
    applyParams(parseSearchChipQuery(label, tabHint));
  }

  return (
    <section id="search" className="relative overflow-hidden py-24 sm:py-28">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute right-1/3 top-0 h-40 w-40 rounded-full bg-[var(--chart-blue)] opacity-10 blur-3xl" />
        <div className="absolute left-1/4 bottom-0 h-40 w-40 rounded-full bg-[var(--chart-violet)] opacity-10 blur-3xl" />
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
              saveStoredRecent(params);
              applyParams(params);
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
                {recentItems.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => applyParams(item.params)}
                    className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-muted/40 px-3 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {item.label}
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
                      onClick={() => applyChip(s)}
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
