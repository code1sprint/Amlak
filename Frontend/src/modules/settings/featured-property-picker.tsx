"use client";

/**
 * Pick CRM property files for the landing «املاک ویژه» section.
 */

import * as React from "react";
import {
  CheckIcon,
  ChevronDownIcon,
  GripVerticalIcon,
  Loader2Icon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react";
import { toast } from "sonner";

import {
  DEAL_TYPE_LABELS,
  PROPERTY_TYPE_LABELS,
} from "@/constants";
import type { LandingFeaturedListing, Property } from "@/types";
import { DealType, PropertyType } from "@/types";
import * as propertyService from "@/services/property-service";
import { resolveMediaUrl } from "@/utils/media";
import { hasOverlay } from "@/lib/landing-public-overlay";
import { FeaturedListingOverlayEditor } from "@/modules/settings/featured-listing-overlay";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function propertyPlace(p: Property): string {
  const full = p.fullAddress?.trim();
  if (full) return full;
  return [p.district, p.city].filter(Boolean).join("، ") || p.address;
}

function propertyThumb(p: Property): string | undefined {
  const imgs = p.images ?? [];
  if (!imgs.length) return undefined;
  const idx =
    typeof p.coverImageIndex === "number" &&
    p.coverImageIndex >= 0 &&
    p.coverImageIndex < imgs.length
      ? p.coverImageIndex
      : 0;
  return resolveMediaUrl(imgs[idx]) ?? imgs[idx];
}

function dealLabel(dealType?: DealType): string {
  if (!dealType) return "—";
  return DEAL_TYPE_LABELS[dealType] ?? dealType;
}

function typeLabel(t: PropertyType): string {
  return PROPERTY_TYPE_LABELS[t] ?? t;
}

export function FeaturedPropertyPicker({
  listings,
  onChange,
  disabled,
}: {
  listings: LandingFeaturedListing[];
  onChange: (listings: LandingFeaturedListing[]) => void;
  disabled?: boolean;
}) {
  const selectedIds = React.useMemo(
    () => listings.map((l) => l.propertyId),
    [listings],
  );
  const [loading, setLoading] = React.useState(true);
  const [catalog, setCatalog] = React.useState<Property[]>([]);
  const [selectedCache, setSelectedCache] = React.useState<
    Record<string, Property>
  >({});
  const [search, setSearch] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [expandedId, setExpandedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const t = window.setTimeout(() => setQuery(search.trim()), 300);
    return () => window.clearTimeout(t);
  }, [search]);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const page = await propertyService.getProperties({
          page: 1,
          limit: 100,
          search: query || undefined,
          sortBy: "updatedAt",
          sortOrder: "desc",
        });
        if (cancelled) return;
        const list = page.data ?? [];
        setCatalog(list);
        setSelectedCache((prev) => {
          const next = { ...prev };
          for (const p of list) {
            if (selectedIds.includes(p.id)) next[p.id] = p;
          }
          return next;
        });
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "بارگذاری فایل‌های ملکی ناموفق بود",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // selectedIds intentionally omitted — merge happens when catalog loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  const resolvedIdsRef = React.useRef(new Set<string>());

  React.useEffect(() => {
    let cancelled = false;
    const missing = selectedIds.filter(
      (id) => !selectedCache[id] && !resolvedIdsRef.current.has(id),
    );
    if (!missing.length) return;
    missing.forEach((id) => resolvedIdsRef.current.add(id));
    (async () => {
      const found = await Promise.all(
        missing.map((id) => propertyService.getPropertyById(id)),
      );
      if (cancelled) return;
      setSelectedCache((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const p of found) {
          if (p) {
            next[p.id] = p;
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedIds]);

  const selectedSet = React.useMemo(
    () => new Set(selectedIds),
    [selectedIds],
  );

  function toggle(id: string) {
    if (disabled) return;
    if (selectedSet.has(id)) {
      onChange(listings.filter((l) => l.propertyId !== id));
      if (expandedId === id) setExpandedId(null);
      return;
    }
    const fromCatalog = catalog.find((p) => p.id === id);
    if (fromCatalog) {
      setSelectedCache((prev) => ({ ...prev, [id]: fromCatalog }));
    }
    onChange([...listings, { propertyId: id, overlay: {} }]);
    setExpandedId(id);
  }

  function move(id: string, dir: -1 | 1) {
    const idx = listings.findIndex((l) => l.propertyId === id);
    if (idx < 0) return;
    const next = idx + dir;
    if (next < 0 || next >= listings.length) return;
    const copy = [...listings];
    const [item] = copy.splice(idx, 1);
    copy.splice(next, 0, item);
    onChange(copy);
  }

  function patchOverlay(id: string, overlay: LandingFeaturedListing["overlay"]) {
    onChange(
      listings.map((l) => (l.propertyId === id ? { ...l, overlay } : l)),
    );
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label>انتخاب از فایل‌های ملکی</Label>
        <p className="text-xs text-muted-foreground">
          فایل را انتخاب کنید، سپس در «نمایش در سایت» عنوان، موقعیت و قیمت
          عمومی را عوض کنید. فایل واقعی CRM دست‌نخورده می‌ماند.
        </p>
        <div className="relative">
          <SearchIcon className="pointer-events-none absolute right-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pr-9"
            placeholder="جستجو بر اساس عنوان، کد، محله…"
            value={search}
            disabled={disabled}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {selectedIds.length > 0 ? (
        <div className="space-y-2 rounded-lg border p-3">
          <p className="text-sm font-medium">
            انتخاب‌شده‌ها ({selectedIds.length})
          </p>
          <ul className="space-y-2">
            {listings.map((listing, idx) => {
              const id = listing.propertyId;
              const p = selectedCache[id];
              const open = expandedId === id;
              return (
                <li
                  key={id}
                  className="space-y-2 rounded-md border bg-muted/30 px-2 py-1.5"
                >
                  <div className="flex items-center gap-2">
                    <GripVerticalIcon className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {p
                        ? `${p.code ? `${p.code} · ` : ""}${p.title}`
                        : id}
                    </span>
                    {hasOverlay(listing.overlay) ? (
                      <Badge variant="secondary" className="text-[10px]">
                        سفارشی
                      </Badge>
                    ) : null}
                    <div className="flex shrink-0 gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        disabled={disabled}
                        onClick={() => setExpandedId(open ? null : id)}
                      >
                        نمایش در سایت
                        <ChevronDownIcon
                          className={cn(
                            "size-3.5 transition-transform",
                            open && "rotate-180",
                          )}
                        />
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        disabled={disabled || idx === 0}
                        onClick={() => move(id, -1)}
                        aria-label="بالا"
                      >
                        ↑
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        disabled={disabled || idx === listings.length - 1}
                        onClick={() => move(id, 1)}
                        aria-label="پایین"
                      >
                        ↓
                      </Button>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="ghost"
                        className="text-destructive"
                        disabled={disabled}
                        onClick={() => toggle(id)}
                        aria-label="حذف از ویژه"
                      >
                        <Trash2Icon className="size-3.5" />
                      </Button>
                    </div>
                  </div>
                  {open ? (
                    <FeaturedListingOverlayEditor
                      property={p}
                      overlay={listing.overlay ?? {}}
                      disabled={disabled}
                      switchId={`hide-landing-image-${id}`}
                      onChange={(overlay) => patchOverlay(id, overlay)}
                    />
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ) : (
        <p className="rounded-lg border border-dashed px-3 py-6 text-center text-sm text-muted-foreground">
          هنوز ملکی انتخاب نشده است.
        </p>
      )}

      <div className="max-h-80 space-y-2 overflow-y-auto rounded-lg border p-2">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" />
            در حال بارگذاری فایل‌ها…
          </div>
        ) : catalog.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            فایلی یافت نشد.
          </p>
        ) : (
          catalog.map((p) => {
            const selected = selectedSet.has(p.id);
            const thumb = propertyThumb(p);
            return (
              <button
                key={p.id}
                type="button"
                disabled={disabled}
                onClick={() => toggle(p.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border p-2 text-right transition-colors",
                  selected
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/40",
                  disabled && "opacity-60",
                )}
              >
                <div className="relative size-12 shrink-0 overflow-hidden rounded-md bg-muted">
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={thumb}
                      alt=""
                      className="size-full object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-sm font-medium">{p.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {p.code ? `${p.code} · ` : ""}
                    {propertyPlace(p)}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <Badge variant="secondary" className="text-[10px]">
                      {typeLabel(p.propertyType)}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      {dealLabel(p.dealType)}
                    </Badge>
                  </div>
                </div>
                <span
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-full border",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/30",
                  )}
                >
                  {selected ? <CheckIcon className="size-3.5" /> : null}
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
