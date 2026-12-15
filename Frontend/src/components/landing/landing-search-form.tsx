"use client";

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Search, ChevronDown, Check, SlidersHorizontal, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { CTAButton } from "@/components/landing/ui/blocks";
import { useLandingContent } from "@/components/landing-content-provider";
import { IRAN_PROVINCE_NAMES, getCitiesForProvince } from "@/constants";
import { resolveLandingIcon } from "@/lib/landing-icons";
import type { LandingFeaturedProperty, LandingSmartSearch } from "@/types";
import type { LandingSearchParams } from "@/lib/landing-property-filter";

function normalizeOptionSearch(value: string): string {
  return value
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\u200c/g, " ")
    .trim()
    .toLowerCase();
}

function SearchDropdown({
  label,
  icon: Icon,
  placeholder,
  options,
  value,
  onChange,
  searchable,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  placeholder: string;
  options: string[];
  value: string | null;
  onChange: (value: string | null) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [filterText, setFilterText] = React.useState("");
  const ref = React.useRef<HTMLDivElement>(null);

  const close = React.useCallback(() => {
    setOpen(false);
    setFilterText("");
  }, []);

  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) close();
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [close]);

  const showSearch = searchable ?? options.length > 8;
  const filteredOptions = React.useMemo(() => {
    const q = normalizeOptionSearch(filterText);
    if (!q) return options;
    return options.filter((opt) => normalizeOptionSearch(opt).includes(q));
  }, [options, filterText]);

  return (
    <div ref={ref} className="relative">
      <span className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</span>
      <button
        type="button"
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
        className={cn(
          "flex w-full items-center gap-2 rounded-xl border bg-card px-3 py-2.5 text-start text-sm transition-colors",
          open ? "border-foreground/30" : "border-border/70 hover:border-foreground/20",
        )}
      >
        <Icon className="size-4 shrink-0 text-muted-foreground" />
        <span className={cn("min-w-0 flex-1 truncate", value ? "text-foreground" : "text-muted-foreground")}>
          {value ?? placeholder}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="absolute z-30 mt-1.5 w-full overflow-hidden rounded-xl border border-border/70 bg-card shadow-xl shadow-black/10"
          >
            {showSearch ? (
              <div className="border-b border-border/60 p-1.5">
                <div className="flex items-center gap-1.5 rounded-lg bg-muted/50 px-2.5 py-1.5">
                  <Search className="size-3.5 shrink-0 text-muted-foreground" />
                  <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder={`جستجوی ${label}...`}
                    autoFocus
                    className="min-w-0 flex-1 bg-transparent text-xs text-foreground outline-none placeholder:text-muted-foreground"
                  />
                  {filterText ? (
                    <button
                      type="button"
                      onClick={() => setFilterText("")}
                      className="text-muted-foreground hover:text-foreground"
                      aria-label="پاک کردن جستجو"
                    >
                      <X className="size-3" />
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
            <ul className="max-h-60 overflow-auto p-1">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onChange(null);
                    close();
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm text-muted-foreground transition-colors hover:bg-muted"
                >
                  {placeholder}
                </button>
              </li>
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-2 text-center text-xs text-muted-foreground">
                  موردی یافت نشد
                </li>
              ) : (
                filteredOptions.map((opt) => (
                  <li key={opt}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(opt);
                        close();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-start text-sm text-foreground transition-colors hover:bg-muted"
                    >
                      {opt}
                      {value === opt ? <Check className="size-3.5 text-[var(--chart-blue)]" /> : null}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

function paramsToFieldValues(params: LandingSearchParams): Record<string, string | null> {
  return {
    province: params.province ?? null,
    city: params.city ?? null,
    neighborhood: params.neighborhood ?? null,
    type: params.type ?? null,
    price: params.price ?? null,
    area: params.area ?? null,
    rooms: params.rooms ?? null,
  };
}

function dedupeStrings(values: Array<string | undefined | null>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const v = raw?.trim();
    if (!v || seen.has(v)) continue;
    seen.add(v);
    out.push(v);
  }
  return out;
}

export function LandingSearchForm({
  search,
  initial,
  onSubmit,
  layoutId = "search-tab-pill",
  className,
  includeAllTab = false,
  variant = "default",
}: {
  search: LandingSmartSearch;
  initial?: LandingSearchParams;
  onSubmit: (params: LandingSearchParams) => void;
  layoutId?: string;
  className?: string;
  /** When true, adds an «همه» tab so clearing deal-type filter is explicit. */
  includeAllTab?: boolean;
  /** Narrow single-column layout for listings sticky sidebar / sheet. */
  variant?: "default" | "sidebar";
}) {
  const { content } = useLandingContent();
  const featuredItems = React.useMemo<LandingFeaturedProperty[]>(
    () => content.featured?.items ?? [],
    [content.featured?.items],
  );

  const isSidebar = variant === "sidebar";
  const baseTabs = search.tabs?.length ? search.tabs : [{ id: "buy", label: "خرید" }];
  const tabs = React.useMemo(
    () =>
      includeAllTab
        ? [{ id: "all", label: "همه" }, ...baseTabs.filter((t) => t.id !== "all")]
        : baseTabs,
    [baseTabs, includeAllTab],
  );

  const defaultTab = includeAllTab ? "all" : baseTabs[0]?.id || "buy";

  const [tab, setTab] = React.useState(initial?.tab || defaultTab);
  const [facilities, setFacilities] = React.useState<string[]>(initial?.facilities ?? []);
  const [fieldValues, setFieldValues] = React.useState<Record<string, string | null>>(
    () => paramsToFieldValues(initial ?? {}),
  );

  React.useEffect(() => {
    if (!tabs.some((t) => t.id === tab)) {
      setTab(defaultTab);
    }
  }, [tabs, tab, defaultTab]);

  // Sync when URL/filters change (e.g. chip removal / clear-all while panel is open).
  const initialKey = JSON.stringify(initial ?? {});
  React.useEffect(() => {
    const next = initial ?? {};
    setTab(next.tab && next.tab !== "all" ? next.tab : defaultTab);
    setFacilities(next.facilities ?? []);
    setFieldValues(paramsToFieldValues(next));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync only when query snapshot changes
  }, [initialKey, defaultTab]);

  const toggleFacility = (f: string) =>
    setFacilities((prev) => (prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]));

  function setField(id: string, value: string | null) {
    setFieldValues((prev) => {
      const next = { ...prev, [id]: value };
      if (id === "province") {
        const provinceCities = value ? getCitiesForProvince(value) : [];
        if (value && next.city && !provinceCities.includes(next.city)) {
          next.city = null;
          next.neighborhood = null;
        }
      } else if (id === "city" && prev.city !== value) {
        next.neighborhood = null;
      }
      return next;
    });
  }

  const resolvedFields = React.useMemo(() => {
    const hasProvince = search.fields.some((f) => f.id === "province");
    const provinceField = {
      id: "province",
      label: "استان",
      icon: "Map",
      placeholder: "انتخاب استان",
      options: IRAN_PROVINCE_NAMES,
    };

    const selectedProvince = fieldValues.province;
    const selectedCity = fieldValues.city;

    const baseFields = hasProvince
      ? search.fields
      : (() => {
          const cityIdx = search.fields.findIndex((f) => f.id === "city");
          if (cityIdx === -1) return [provinceField, ...search.fields];
          return [
            ...search.fields.slice(0, cityIdx),
            provinceField,
            ...search.fields.slice(cityIdx),
          ];
        })();

    return baseFields.map((f) => {
      if (f.id === "province") {
        return { ...f, options: IRAN_PROVINCE_NAMES };
      }
      if (f.id === "city") {
        if (selectedProvince) {
          return { ...f, options: getCitiesForProvince(selectedProvince) };
        }
        const publishedCities = featuredItems.map((p) => p.city);
        return { ...f, options: dedupeStrings([...publishedCities, ...f.options]) };
      }
      if (f.id === "neighborhood") {
        const matchingDistricts = featuredItems
          .filter((p) => {
            if (selectedProvince && p.province && p.province !== selectedProvince) {
              return false;
            }
            if (selectedCity && p.city && p.city !== selectedCity) {
              return false;
            }
            return true;
          })
          .map((p) => p.district);
        const options = selectedProvince || selectedCity
          ? dedupeStrings(matchingDistricts)
          : dedupeStrings([...matchingDistricts, ...f.options]);
        return { ...f, options };
      }
      return f;
    });
  }, [search.fields, fieldValues.province, fieldValues.city, featuredItems]);

  function handleSubmit() {
    onSubmit({
      tab: tab === "all" ? undefined : tab,
      province: fieldValues.province ?? undefined,
      city: fieldValues.city ?? undefined,
      neighborhood: fieldValues.neighborhood ?? undefined,
      type: fieldValues.type ?? undefined,
      price: fieldValues.price ?? undefined,
      area: fieldValues.area ?? undefined,
      rooms: fieldValues.rooms ?? undefined,
      q: initial?.q,
      facilities,
    });
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-2xl border border-border/60 bg-card shadow-xl shadow-black/5",
        className,
      )}
    >
      <div
        className={cn(
          "flex items-center gap-1 border-b border-border/60 bg-muted/30 p-2",
          isSidebar && "w-full",
        )}
      >
        <div
          className={cn(
            "flex gap-1 rounded-xl bg-background p-1",
            isSidebar ? "w-full" : undefined,
          )}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "relative rounded-lg py-1.5 text-sm font-medium transition-colors",
                isSidebar ? "flex-1 px-2 text-center" : "px-5",
              )}
              style={{ color: tab === t.id ? "var(--foreground)" : "var(--muted-foreground)" }}
            >
              {tab === t.id ? (
                <motion.span
                  layoutId={layoutId}
                  className="absolute inset-0 rounded-lg bg-primary"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              ) : null}
              <span
                className="relative z-10"
                style={{ color: tab === t.id ? "var(--primary-foreground)" : undefined }}
              >
                {t.label}
              </span>
            </button>
          ))}
        </div>
        {!isSidebar ? (
          <span className="ms-auto hidden items-center gap-1.5 rounded-lg bg-card px-3 py-1.5 text-xs text-muted-foreground sm:inline-flex">
            <SlidersHorizontal className="size-3.5" /> فیلتر پیشرفته
          </span>
        ) : null}
      </div>

      <div
        className={cn(
          "grid",
          isSidebar
            ? "grid-cols-1 gap-3 p-4"
            : "grid-cols-1 gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3",
        )}
      >
        {resolvedFields.map((f) => (
          <SearchDropdown
            key={f.id}
            label={f.label}
            icon={resolveLandingIcon(f.icon)}
            placeholder={f.placeholder}
            options={f.options}
            value={fieldValues[f.id] ?? null}
            onChange={(v) => setField(f.id, v)}
            searchable={f.id === "province" || f.id === "city" || f.id === "neighborhood"}
          />
        ))}
      </div>

      <div
        className={cn(
          "flex flex-wrap items-center gap-2 pb-2",
          isSidebar ? "px-4" : "px-5",
        )}
      >
        <span className="text-xs font-medium text-muted-foreground">{search.facilitiesLabel}:</span>
        {search.facilities.map((f) => {
          const active = facilities.includes(f);
          return (
            <button
              key={f}
              type="button"
              onClick={() => toggleFacility(f)}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs transition-all",
                active
                  ? "border-[var(--chart-blue)]/40 bg-[var(--chart-blue)]/10 text-[var(--chart-blue)]"
                  : "border-border/70 bg-card text-muted-foreground hover:border-foreground/20 hover:text-foreground",
              )}
            >
              {active ? <Check className="size-3" /> : null}
              {f}
            </button>
          );
        })}
        {facilities.length > 0 ? (
          <button
            type="button"
            onClick={() => setFacilities([])}
            className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-3" /> پاک کردن
          </button>
        ) : null}
      </div>

      <div
        className={cn(
          "border-t border-border/60 bg-muted/20 py-4",
          isSidebar ? "px-4" : "px-5",
        )}
      >
        <CTAButton onClick={handleSubmit} icon={false} className="w-full">
          <Search className="size-4" /> {search.submitLabel}
        </CTAButton>
      </div>
    </div>
  );
}
