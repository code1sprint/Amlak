"use client";

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import {
  Loader2Icon,
  MapPinIcon,
  SearchIcon,
} from "lucide-react";

import { IRAN_PROVINCE_NAMES, getCitiesForProvince } from "@/constants";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SelectField } from "@/components/ui/select-field";
import { useDebounce } from "@/hooks/use-debounce";
import {
  searchPlaces,
  type PlaceSearchResult,
} from "@/services/property-service";

const ALL = "__all__";

function isAll(value?: string | null): boolean {
  return !value || value === ALL || value === "__all__" || value === "همه";
}

export interface MapPlaceSearchProps {
  /** Initial province bias (from map filters or wizard form). */
  province?: string;
  /** Initial city bias (from map filters or wizard form). */
  city?: string;
  onSelect: (result: PlaceSearchResult) => void;
  /** Called when the user clears a previous place pin (map page). */
  onClear?: () => void;
  /**
   * `overlay` — floating button on the map canvas.
   * `inline` — normal form button (property wizard).
   */
  variant?: "overlay" | "inline";
  triggerLabel?: string;
  className?: string;
}

/**
 * Trigger + dialog for street/alley place search.
 * Search is scoped by province/city; matching results are listed for the user to pick.
 */
export function MapPlaceSearch({
  province: initialProvince,
  city: initialCity,
  onSelect,
  onClear,
  variant = "overlay",
  triggerLabel = "جستجوی خیابان",
  className,
}: MapPlaceSearchProps) {
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [province, setProvince] = React.useState(ALL);
  const [city, setCity] = React.useState(ALL);
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [results, setResults] = React.useState<PlaceSearchResult[]>([]);
  const [searched, setSearched] = React.useState(false);
  const debounced = useDebounce(query.trim(), 350);

  const provinceCities = React.useMemo(
    () => (!isAll(province) ? getCitiesForProvince(province) : []),
    [province],
  );

  React.useEffect(() => {
    if (!dialogOpen) return;
    setProvince(
      initialProvince && !isAll(initialProvince) ? initialProvince : ALL,
    );
    setCity(initialCity && !isAll(initialCity) ? initialCity : ALL);
    setQuery("");
    setResults([]);
    setError(null);
    setSearched(false);
    setLoading(false);
  }, [dialogOpen, initialProvince, initialCity]);

  React.useEffect(() => {
    if (!dialogOpen) return;

    if (isAll(province) || isAll(city)) {
      setResults([]);
      setLoading(false);
      setError(null);
      setSearched(false);
      return;
    }

    if (debounced.length < 2) {
      setResults([]);
      setLoading(false);
      setError(null);
      setSearched(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSearched(true);

    searchPlaces({
      q: debounced,
      city,
      province,
      limit: 10,
      signal: controller.signal,
    })
      .then((data) => {
        setResults(data);
        setLoading(false);
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setResults([]);
        setLoading(false);
        setError("جستجوی مکان موقتاً در دسترس نیست");
      });

    return () => controller.abort();
  }, [dialogOpen, debounced, city, province]);

  const handleProvinceChange = (next: string) => {
    setProvince(next);
    setCity(ALL);
    setResults([]);
    setSearched(false);
    setError(null);
  };

  const handleSelect = (result: PlaceSearchResult) => {
    onSelect(result);
    setDialogOpen(false);
  };

  const canSearch = !isAll(province) && !isAll(city);
  const locationHint = !canSearch
    ? "ابتدا استان و شهر را انتخاب کنید تا جستجو محدود به همان محدوده شود."
    : null;

  const trigger =
    variant === "overlay" ? (
      <div
        className={cn(
          "pointer-events-auto absolute top-3 left-3 z-20",
          className,
        )}
      >
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-9 gap-2 bg-background/95 shadow-sm backdrop-blur"
          onClick={() => setDialogOpen(true)}
        >
          <SearchIcon className="size-4" />
          {triggerLabel}
        </Button>
      </div>
    ) : (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn("gap-2", className)}
        onClick={() => setDialogOpen(true)}
      >
        <SearchIcon className="size-4" />
        {triggerLabel}
      </Button>
    );

  return (
    <>
      {trigger}

      <ResponsiveDialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <ResponsiveDialogContent className="sm:max-w-lg" dir="rtl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>جستجوی خیابان یا کوچه</ResponsiveDialogTitle>
            <ResponsiveDialogDescription>
              استان و شهر را مشخص کنید، سپس نام خیابان یا کوچه را جستجو کنید و
              از بین نتایج، موقعیت درست را انتخاب کنید.
            </ResponsiveDialogDescription>
          </ResponsiveDialogHeader>

          <div className="max-h-[min(54vh,calc(100dvh-13.5rem))] space-y-3 overflow-y-auto pr-1">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <SelectField
                value={province}
                onValueChange={handleProvinceChange}
                triggerClassName="h-9 w-full"
                placeholder="استان"
                options={[
                  { value: ALL, label: "انتخاب استان" },
                  ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                ]}
              />
              <SelectField
                value={city}
                onValueChange={setCity}
                disabled={isAll(province)}
                triggerClassName="h-9 w-full"
                placeholder={isAll(province) ? "ابتدا استان" : "انتخاب شهر"}
                options={[
                  {
                    value: ALL,
                    label: isAll(province) ? "ابتدا استان" : "انتخاب شهر",
                  },
                  ...provinceCities.map((c) => ({ value: c, label: c })),
                ]}
              />
            </div>

            <div className="relative">
              <SearchIcon className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="مثلاً خیابان امام، کوچه گلستان…"
                className="h-9 pr-9"
                disabled={!canSearch}
                autoComplete="off"
                aria-label="نام خیابان یا کوچه"
              />
              {loading ? (
                <Loader2Icon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
              ) : null}
            </div>

            {locationHint ? (
              <p className="text-sm text-muted-foreground">{locationHint}</p>
            ) : null}

            {canSearch ? (
              <div className="max-h-64 overflow-y-auto rounded-xl border">
                {loading && results.length === 0 && !error ? (
                  <div className="px-3 py-4 text-sm text-muted-foreground">
                    در حال جستجو…
                  </div>
                ) : null}
                {error ? (
                  <div className="px-3 py-4 text-sm text-destructive">
                    {error}
                  </div>
                ) : null}
                {!loading &&
                !error &&
                searched &&
                results.length === 0 &&
                debounced.length >= 2 ? (
                  <div className="px-3 py-4 text-sm text-muted-foreground">
                    خیابانی با این نام در {city} یافت نشد.
                  </div>
                ) : null}
                {!loading && !error && !searched && debounced.length < 2 ? (
                  <div className="px-3 py-4 text-sm text-muted-foreground">
                    حداقل ۲ حرف وارد کنید تا نتایج نمایش داده شود.
                  </div>
                ) : null}
                {results.length > 0 ? (
                  <ul role="listbox" className="divide-y py-1">
                    {results.map((item, index) => (
                      <li
                        key={`${item.lat}-${item.lng}-${index}`}
                        role="option"
                      >
                        <button
                          type="button"
                          className="flex w-full items-start gap-2 px-3 py-2.5 text-right text-sm transition-colors hover:bg-muted"
                          onClick={() => handleSelect(item)}
                        >
                          <MapPinIcon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                          <span className="leading-snug">
                            {item.displayName}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}

            {onClear ? (
              <div className="flex justify-start">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onClear();
                    setDialogOpen(false);
                  }}
                >
                  پاک کردن نشانگر جستجو
                </Button>
              </div>
            ) : null}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </>
  );
}
