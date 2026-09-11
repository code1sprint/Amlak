"use client";

/**
 * AMLAK CRM — Smart Property Search
 * ---------------------------------
 * Advanced filtering with saved filters and recent searches.
 */

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BookmarkIcon,
  Building2Icon,
  ClockIcon,
  SaveIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  StarIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  IRANIAN_CITIES,
  PROPERTY_TYPE_LABELS,
  PROPERTY_STATUS_COLORS,
  PropertyStatus,
  PropertyType,
  TEHRAN_DISTRICTS,
} from "@/constants";
import type { Property } from "@/types";
import { getProperties } from "@/services/property-service";
import { useUserStore } from "@/store/user-store";
import { PageHeader, EmptyState, type Breadcrumb } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/ui/select-field";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formatCurrency } from "@/utils/format";
import { cn } from "@/lib/utils";

interface SmartFilter {
  city: string;
  district: string;
  propertyType: PropertyType | "ALL";
  status: PropertyStatus | "ALL";
  rooms: string;
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  parking: boolean;
  elevator: boolean;
  warehouse: boolean;
}

const DEFAULT_FILTER: SmartFilter = {
  city: "ALL",
  district: "ALL",
  propertyType: "ALL",
  status: "ALL",
  rooms: "ALL",
  minPrice: "",
  maxPrice: "",
  minArea: "",
  maxArea: "",
  parking: false,
  elevator: false,
  warehouse: false,
};

interface SavedFilter {
  id: string;
  name: string;
  filter: SmartFilter;
}

const STORAGE_KEY = "amlak-saved-filters";
const RECENT_KEY = "amlak-recent-searches";

export default function SmartSearchPage() {
  const { users } = useUserStore();
  const [filter, setFilter] = React.useState<SmartFilter>(DEFAULT_FILTER);
  const [results, setResults] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"newest" | "priceAsc" | "priceDesc" | "areaDesc">("newest");

  const [savedFilters, setSavedFilters] = React.useState<SavedFilter[]>([]);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);
  const [saveName, setSaveName] = React.useState("");
  const [showSaveInput, setShowSaveInput] = React.useState(false);

  React.useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSavedFilters(JSON.parse(saved));
      const recent = localStorage.getItem(RECENT_KEY);
      if (recent) setRecentSearches(JSON.parse(recent));
    } catch {
      /* ignore */
    }
  }, []);

  function update<K extends keyof SmartFilter>(key: K, value: SmartFilter[K]) {
    setFilter((f) => ({ ...f, [key]: value }));
  }

  async function runSearch(filterToUse: SmartFilter = filter) {
    setLoading(true);
    setHasSearched(true);
    const all = await getProperties({ limit: 9999 });
    const filtered = all.data.filter((p) => {
      if (filterToUse.city !== "ALL" && p.city !== filterToUse.city) return false;
      if (filterToUse.district !== "ALL" && p.district !== filterToUse.district) return false;
      if (filterToUse.propertyType !== "ALL" && p.propertyType !== filterToUse.propertyType) return false;
      if (filterToUse.status !== "ALL" && p.status !== filterToUse.status) return false;
      if (filterToUse.rooms !== "ALL") {
        if (filterToUse.rooms === "4+") {
          if (p.rooms < 4) return false;
        } else if (p.rooms !== Number(filterToUse.rooms)) return false;
      }
      if (filterToUse.minPrice && p.price < Number(filterToUse.minPrice)) return false;
      if (filterToUse.maxPrice && p.price > Number(filterToUse.maxPrice)) return false;
      if (filterToUse.minArea && p.area < Number(filterToUse.minArea)) return false;
      if (filterToUse.maxArea && p.area > Number(filterToUse.maxArea)) return false;
      if (filterToUse.parking && !p.parking) return false;
      if (filterToUse.elevator && !p.elevator) return false;
      if (filterToUse.warehouse && !p.warehouse) return false;
      return true;
    });

    const sorted = [...filtered].sort((a, b) => {
      switch (sortBy) {
        case "priceAsc":
          return a.price - b.price;
        case "priceDesc":
          return b.price - a.price;
        case "areaDesc":
          return b.area - a.area;
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    setResults(sorted);
    setLoading(false);

    // Save recent search summary.
    const summary = `${filterToUse.city !== "ALL" ? filterToUse.city : "همه"} - ${filterToUse.propertyType !== "ALL" ? PROPERTY_TYPE_LABELS[filterToUse.propertyType] : "همه نوع"}`;
    setRecentSearches((prev) => {
      const next = [summary, ...prev.filter((s) => s !== summary)].slice(0, 5);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }

  function resetFilters() {
    setFilter(DEFAULT_FILTER);
    setResults([]);
    setHasSearched(false);
  }

  function handleSaveFilter() {
    if (!saveName.trim()) return;
    const entry: SavedFilter = {
      id: `sf-${Date.now()}`,
      name: saveName.trim(),
      filter: { ...filter },
    };
    const next = [entry, ...savedFilters];
    setSavedFilters(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setSaveName("");
    setShowSaveInput(false);
    toast.success("فیلتر ذخیره شد");
  }

  function applySavedFilter(sf: SavedFilter) {
    setFilter(sf.filter);
    void runSearch(sf.filter);
    toast.success(`فیلتر «${sf.name}» اعمال شد`);
  }

  function deleteSavedFilter(id: string) {
    const next = savedFilters.filter((s) => s.id !== id);
    setSavedFilters(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "جستجوی هوشمند" },
  ];

  const activeCount = React.useMemo(
    () =>
      Object.entries(filter).reduce((sum, [k, v]) => {
        if (k === "parking" || k === "elevator" || k === "warehouse") {
          return sum + (v ? 1 : 0);
        }
        if (v !== "ALL" && v !== "") return sum + 1;
        return sum;
      }, 0),
    [filter],
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="جستجوی هوشمند املاک"
        description="جستجوی پیشرفته با فیلترهای دقیق و ذخیره فیلترها"
        breadcrumbs={breadcrumbs}
      />

      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        {/* Filter sidebar */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold">
                <SlidersHorizontalIcon className="h-4 w-4" />
                فیلترها
                {activeCount > 0 && (
                  <Badge variant="secondary" className="text-xs">{activeCount}</Badge>
                )}
              </h3>
              <button onClick={resetFilters} className="text-xs text-muted-foreground hover:text-foreground">
                پاک کردن
              </button>
            </div>

            <div className="space-y-4">
              <FilterSelect
                label="شهر"
                value={filter.city}
                onChange={(v) => update("city", v)}
                options={[
                  { value: "ALL", label: "همه" },
                  ...IRANIAN_CITIES.map((c) => ({ value: c, label: c })),
                ]}
              />
              <FilterSelect
                label="منطقه"
                value={filter.district}
                onChange={(v) => update("district", v)}
                options={[
                  { value: "ALL", label: "همه" },
                  ...TEHRAN_DISTRICTS.map((d) => ({ value: d, label: d })),
                ]}
              />
              <FilterSelect
                label="نوع ملک"
                value={filter.propertyType}
                onChange={(v) => update("propertyType", v as SmartFilter["propertyType"])}
                options={[
                  { value: "ALL", label: "همه" },
                  ...Object.values(PropertyType).map((t) => ({
                    value: t,
                    label: PROPERTY_TYPE_LABELS[t],
                  })),
                ]}
              />
              <FilterSelect
                label="وضعیت"
                value={filter.status}
                onChange={(v) => update("status", v as SmartFilter["status"])}
                options={[
                  { value: "ALL", label: "همه" },
                  ...Object.values(PropertyStatus).map((s) => ({
                    value: s,
                    label: s,
                  })),
                ]}
              />
              <FilterSelect
                label="تعداد اتاق"
                value={filter.rooms}
                onChange={(v) => update("rooms", v)}
                options={[
                  { value: "ALL", label: "همه" },
                  { value: "1", label: "۱" },
                  { value: "2", label: "۲" },
                  { value: "3", label: "۳" },
                  { value: "4+", label: "۴ به بالا" },
                ]}
              />

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">حداقل قیمت</label>
                  <Input
                    type="number"
                    value={filter.minPrice}
                    onChange={(e) => update("minPrice", e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">حداکثر قیمت</label>
                  <Input
                    type="number"
                    value={filter.maxPrice}
                    onChange={(e) => update("maxPrice", e.target.value)}
                    placeholder="∞"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">حداقل متراژ</label>
                  <Input
                    type="number"
                    value={filter.minArea}
                    onChange={(e) => update("minArea", e.target.value)}
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">حداکثر متراژ</label>
                  <Input
                    type="number"
                    value={filter.maxArea}
                    onChange={(e) => update("maxArea", e.target.value)}
                    placeholder="∞"
                  />
                </div>
              </div>

              <div className="space-y-2 border-t pt-3">
                <ToggleRow label="پارکینگ" checked={filter.parking} onChange={(v) => update("parking", v)} />
                <ToggleRow label="آسانسور" checked={filter.elevator} onChange={(v) => update("elevator", v)} />
                <ToggleRow label="انباری" checked={filter.warehouse} onChange={(v) => update("warehouse", v)} />
              </div>

              <Button onClick={() => runSearch()} disabled={loading} className="w-full">
                <SearchIcon className="h-4 w-4" />
                {loading ? "در حال جستجو..." : "جستجو"}
              </Button>

              {showSaveInput ? (
                <div className="flex gap-2">
                  <Input
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="نام فیلتر..."
                  />
                  <Button size="icon" onClick={handleSaveFilter}>
                    <SaveIcon className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button variant="outline" className="w-full" onClick={() => setShowSaveInput(true)}>
                  <BookmarkIcon className="h-4 w-4" />
                  ذخیره فیلتر
                </Button>
              )}
            </div>
          </Card>

          {/* Saved filters */}
          {savedFilters.length > 0 && (
            <Card className="p-4">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <StarIcon className="h-4 w-4" />
                فیلترهای ذخیره شده
              </h4>
              <div className="space-y-1.5">
                {savedFilters.map((sf) => (
                  <div key={sf.id} className="flex items-center gap-2">
                    <button
                      onClick={() => applySavedFilter(sf)}
                      className="flex-1 truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-muted"
                    >
                      {sf.name}
                    </button>
                    <button
                      onClick={() => deleteSavedFilter(sf.id)}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <XIcon className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Recent searches */}
          {recentSearches.length > 0 && (
            <Card className="p-4">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <ClockIcon className="h-4 w-4" />
                جستجوهای اخیر
              </h4>
              <div className="space-y-1">
                {recentSearches.map((s, i) => (
                  <div key={i} className="truncate rounded-md px-2 py-1 text-sm text-muted-foreground">
                    {s}
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Results */}
        <div className="space-y-4">
          {hasSearched && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                {loading
                  ? "در حال جستجو..."
                  : `${results.length} ملک یافت شد`}
              </p>
              <SelectField
                value={sortBy}
                onValueChange={(v) => {
                  setSortBy(v as typeof sortBy);
                  if (hasSearched) void runSearch();
                }}
                triggerClassName="h-9 w-[140px]"
                options={[
                  { value: "newest", label: "جدیدترین" },
                  { value: "priceAsc", label: "ارزان‌ترین" },
                  { value: "priceDesc", label: "گران‌ترین" },
                  { value: "areaDesc", label: "بزرگ‌ترین" },
                ]}
              />
            </div>
          )}

          {!hasSearched ? (
            <EmptyState
              icon={SearchIcon}
              title="جستجوی هوشمند"
              description="فیلترهای مورد نظر را انتخاب کرده و دکمه جستجو را بزنید."
            />
          ) : loading ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-40 animate-pulse rounded-xl bg-muted/50" />
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={Building2Icon}
              title="نتیجه‌ای یافت نشد"
              description="فیلترها را تغییر دهید و دوباره جستجو کنید."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {results.map((property, idx) => (
                <motion.div
                  key={property.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Link href={`/properties/${property.id}`}>
                    <Card className="cursor-pointer p-4 transition-shadow hover:shadow-md">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge variant="outline" className="mb-1 text-xs">{property.code}</Badge>
                          <h3 className="font-semibold leading-tight">{property.title}</h3>
                          <p className="text-xs text-muted-foreground">{property.city} - {property.district}</p>
                        </div>
                        <span className={cn("rounded-full px-2 py-0.5 text-xs", PROPERTY_STATUS_COLORS[property.status])}>
                          {property.status}
                        </span>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="text-sm text-muted-foreground">
                          {property.rooms} خواب · {property.area} م²
                        </div>
                        <div className="font-bold text-primary">{formatCurrency(property.price)}</div>
                      </div>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <SelectField value={value} onValueChange={onChange} triggerClassName="h-9" options={options} />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm">{label}</span>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
