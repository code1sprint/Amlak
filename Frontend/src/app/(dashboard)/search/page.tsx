"use client";

/**
 * AMLAK CRM — Smart Property Search
 * ---------------------------------
 * Advanced filtering by listing specs for consultants / agencies,
 * with boxed result cards that include property photos.
 */

import * as React from "react";
import Link from "next/link";
import {
  BookmarkIcon,
  Building2Icon,
  ClockIcon,
  SearchIcon,
  SlidersHorizontalIcon,
  StarIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  ARCHITECTURE_STYLE_LABELS,
  BUILDING_YEAR_SPAN,
  DEAL_TYPE_LABELS,
  IRAN_PROVINCE_NAMES,
  PARKING_TYPE_LABELS,
  PROPERTY_CONDITION_LABELS,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  SUBURB_KIND_VALUES,
  SUBURB_URBAN_FILTER,
  SUBURB_URBAN_LABEL,
  UNIT_POSITION_LABELS,
  USAGE_TYPE_LABELS,
  ArchitectureStyle,
  DealType,
  ParkingType,
  PropertyCondition,
  PropertyStatus,
  PropertyType,
  UnitPosition,
  UsageType,
  getCitiesForProvince,
} from "@/constants";
import { buildingYearOptions, toPersianDigits } from "@/lib/jalali";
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
import { PropertyCard } from "@/modules/properties/property-card";

interface SmartFilter {
  province: string;
  city: string;
  district: string;
  suburb: string;
  dealType: DealType | "ALL";
  propertyType: PropertyType | "ALL";
  usageType: UsageType | "ALL";
  status: PropertyStatus | "ALL";
  rooms: string;
  buildingAge: string | "ALL";
  architectureStyle: ArchitectureStyle | "ALL";
  parkingType: ParkingType | "ALL";
  propertyCondition: PropertyCondition | "ALL";
  unitPosition: UnitPosition | "ALL";
  minPrice: string;
  maxPrice: string;
  minArea: string;
  maxArea: string;
  minFloor: string;
  maxFloor: string;
  parking: boolean;
  elevator: boolean;
  warehouse: boolean;
}

const DEFAULT_FILTER: SmartFilter = {
  province: "ALL",
  city: "ALL",
  district: "ALL",
  suburb: SUBURB_URBAN_FILTER,
  dealType: "ALL",
  propertyType: "ALL",
  usageType: "ALL",
  status: "ALL",
  rooms: "ALL",
  buildingAge: "ALL",
  architectureStyle: "ALL",
  parkingType: "ALL",
  propertyCondition: "ALL",
  unitPosition: "ALL",
  minPrice: "",
  maxPrice: "",
  minArea: "",
  maxArea: "",
  minFloor: "",
  maxFloor: "",
  parking: false,
  elevator: false,
  warehouse: false,
};

interface SavedFilter {
  id: string;
  name: string;
  filter: SmartFilter;
  /** Unix ms — after this the entry is dropped. */
  expiresAt: number;
}

type SortKey = "newest" | "priceAsc" | "priceDesc" | "areaDesc";

const FILTER_COOKIE = "amlak-saved-filters";
const FILTER_STORAGE_KEY = "amlak-saved-filters-v2";
const RECENT_KEY = "amlak-recent-searches";
const LEGACY_STORAGE_KEY = "amlak-saved-filters";
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const ONE_DAY_SEC = 24 * 60 * 60;
const MAX_SAVED_FILTERS = 5;

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string, maxAgeSec: number) {
  // Clear any stale variants first, then set.
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAgeSec}; SameSite=Lax`;
}

function clearCookie(name: string) {
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${name}=; path=/search; max-age=0; SameSite=Lax`;
}

function isSavedFilterAlive(sf: SavedFilter, now = Date.now()): boolean {
  return typeof sf.expiresAt === "number" && sf.expiresAt > now;
}

function parseSavedList(raw: string | null): SavedFilter[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as SavedFilter[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** Persist list to cookie + localStorage; drops expired / deleted entries. */
function persistSavedFilters(list: SavedFilter[]) {
  const now = Date.now();
  const alive = list
    .filter((sf) => isSavedFilterAlive(sf, now))
    .slice(0, MAX_SAVED_FILTERS);

  try {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    /* ignore */
  }

  if (alive.length === 0) {
    clearCookie(FILTER_COOKIE);
    try {
      localStorage.removeItem(FILTER_STORAGE_KEY);
    } catch {
      /* ignore */
    }
    return [];
  }

  const payload = JSON.stringify(alive);
  const maxExpiry = Math.max(...alive.map((sf) => sf.expiresAt));
  const maxAgeSec = Math.max(1, Math.min(ONE_DAY_SEC, Math.ceil((maxExpiry - now) / 1000)));

  try {
    localStorage.setItem(FILTER_STORAGE_KEY, payload);
  } catch {
    /* ignore */
  }

  try {
    writeCookie(FILTER_COOKIE, payload, maxAgeSec);
  } catch {
    /* cookie may exceed browser size limit — localStorage remains source of truth */
  }

  return alive;
}

function loadSavedFilters(): SavedFilter[] {
  const now = Date.now();
  const fromCookie = parseSavedList(readCookie(FILTER_COOKIE));
  let fromStorage: SavedFilter[] = [];
  try {
    fromStorage = parseSavedList(localStorage.getItem(FILTER_STORAGE_KEY));
  } catch {
    fromStorage = [];
  }

  // Merge by id (newer expiresAt wins), then migrate legacy if nothing else.
  const byId = new Map<string, SavedFilter>();
  for (const sf of [...fromStorage, ...fromCookie]) {
    if (!sf?.id) continue;
    const prev = byId.get(sf.id);
    if (!prev || (sf.expiresAt ?? 0) >= (prev.expiresAt ?? 0)) {
      byId.set(sf.id, sf);
    }
  }

  if (byId.size === 0) {
    try {
      const legacy = parseSavedList(localStorage.getItem(LEGACY_STORAGE_KEY));
      for (const sf of legacy) {
        byId.set(sf.id, {
          ...sf,
          expiresAt: sf.expiresAt && sf.expiresAt > now ? sf.expiresAt : now + ONE_DAY_MS,
        });
      }
    } catch {
      /* ignore */
    }
  }

  return persistSavedFilters([...byId.values()]);
}

function remainingLabel(expiresAt: number): string {
  const ms = expiresAt - Date.now();
  if (ms <= 0) return "منقضی";
  const hours = Math.ceil(ms / (60 * 60 * 1000));
  if (hours >= 24) return "تا ۱ روز";
  if (hours <= 1) return "کمتر از ۱ ساعت";
  return `حدود ${hours} ساعت`;
}

function matchesFilter(p: Property, f: SmartFilter): boolean {
  if (f.province !== "ALL" && (p.province || "") !== f.province) return false;
  if (f.city !== "ALL" && p.city !== f.city) return false;
  if (f.district !== "ALL" && f.district.trim() && !(p.district || "").includes(f.district.trim())) {
    return false;
  }
  if (f.suburb !== "ALL") {
    if (f.suburb === SUBURB_URBAN_FILTER) {
      if (p.suburb === "حومه" || p.suburb === "روستا") return false;
    } else if ((p.suburb || "") !== f.suburb) {
      return false;
    }
  }
  if (f.dealType !== "ALL" && p.dealType !== f.dealType) return false;
  if (f.propertyType !== "ALL" && p.propertyType !== f.propertyType) return false;
  if (f.usageType !== "ALL" && p.usageType !== f.usageType) return false;
  if (f.status !== "ALL" && p.status !== f.status) return false;
  if (f.rooms !== "ALL") {
    if (f.rooms === "4+") {
      if ((p.rooms ?? 0) < 4) return false;
    } else if ((p.rooms ?? 0) !== Number(f.rooms)) return false;
  }
  if (f.buildingAge !== "ALL" && p.buildingAge !== f.buildingAge) return false;
  if (f.architectureStyle !== "ALL" && p.architectureStyle !== f.architectureStyle) {
    return false;
  }
  if (f.parkingType !== "ALL" && p.parkingType !== f.parkingType) return false;
  if (f.propertyCondition !== "ALL" && p.propertyCondition !== f.propertyCondition) {
    return false;
  }
  if (f.unitPosition !== "ALL" && p.unitPosition !== f.unitPosition) return false;
  if (f.minPrice && p.price < Number(f.minPrice)) return false;
  if (f.maxPrice && p.price > Number(f.maxPrice)) return false;
  if (f.minArea && p.area < Number(f.minArea)) return false;
  if (f.maxArea && p.area > Number(f.maxArea)) return false;
  if (f.minFloor && (p.floor ?? 0) < Number(f.minFloor)) return false;
  if (f.maxFloor && (p.floor ?? 0) > Number(f.maxFloor)) return false;
  if (f.parking && !p.parking) return false;
  if (f.elevator && !p.elevator) return false;
  if (f.warehouse && !p.warehouse) return false;
  return true;
}

function sortProperties(list: Property[], sortBy: SortKey): Property[] {
  return [...list].sort((a, b) => {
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
}

function filterSummary(f: SmartFilter): string {
  const parts: string[] = [];
  if (f.city !== "ALL") parts.push(f.city);
  else if (f.province !== "ALL") parts.push(f.province);
  else parts.push("همه شهرها");

  if (f.dealType !== "ALL") parts.push(DEAL_TYPE_LABELS[f.dealType]);
  if (f.propertyType !== "ALL") parts.push(PROPERTY_TYPE_LABELS[f.propertyType]);
  else parts.push("همه انواع");

  return parts.join(" · ");
}

export default function SmartSearchPage() {
  const users = useUserStore((s) => s.users);
  const fetchUsers = useUserStore((s) => s.fetchUsers);
  const [filter, setFilter] = React.useState<SmartFilter>(DEFAULT_FILTER);
  const [results, setResults] = React.useState<Property[]>([]);
  const [loading, setLoading] = React.useState(false);
  const [hasSearched, setHasSearched] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<SortKey>("newest");

  const [savedFilters, setSavedFilters] = React.useState<SavedFilter[]>([]);
  const [recentSearches, setRecentSearches] = React.useState<string[]>([]);

  const cities = React.useMemo(
    () => (filter.province !== "ALL" ? getCitiesForProvince(filter.province) : []),
    [filter.province],
  );

  React.useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  React.useEffect(() => {
    setSavedFilters(loadSavedFilters());
    try {
      const recent = localStorage.getItem(RECENT_KEY);
      if (recent) setRecentSearches(JSON.parse(recent));
    } catch {
      /* ignore */
    }
  }, []);

  function update<K extends keyof SmartFilter>(key: K, value: SmartFilter[K]) {
    setFilter((f) => {
      const next = { ...f, [key]: value };
      if (key === "province") {
        next.city = "ALL";
        next.district = "ALL";
        next.suburb = SUBURB_URBAN_FILTER;
      }
      return next;
    });
  }

  async function runSearch(filterToUse: SmartFilter = filter, sort: SortKey = sortBy) {
    setLoading(true);
    setHasSearched(true);
    try {
      const all = await getProperties({ limit: 9999 });
      const filtered = all.data.filter((p) => matchesFilter(p, filterToUse));
      setResults(sortProperties(filtered, sort));

      const summary = filterSummary(filterToUse);
      setRecentSearches((prev) => {
        const next = [summary, ...prev.filter((s) => s !== summary)].slice(0, 5);
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
        return next;
      });
    } catch {
      toast.error("خطا در دریافت املاک");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function resetFilters() {
    setFilter(DEFAULT_FILTER);
    setResults([]);
    setHasSearched(false);
  }

  const activeCount = React.useMemo(
    () =>
      Object.entries(filter).reduce((sum, [k, v]) => {
        if (k === "parking" || k === "elevator" || k === "warehouse") {
          return sum + (v ? 1 : 0);
        }
        // "—" (داخل شهر) is the baseline default — don't count it as active.
        if (k === "suburb" && v === SUBURB_URBAN_FILTER) return sum;
        if (v !== "ALL" && v !== "") return sum + 1;
        return sum;
      }, 0),
    [filter],
  );

  function handleSaveFilter() {
    if (activeCount === 0) {
      toast.message("حداقل یک فیلتر انتخاب کنید");
      return;
    }
    const entry: SavedFilter = {
      id: `sf-${Date.now()}`,
      name: filterSummary(filter),
      filter: { ...filter },
      expiresAt: Date.now() + ONE_DAY_MS,
    };
    const next = persistSavedFilters([entry, ...savedFilters]);
    setSavedFilters(next);
    toast.success("فیلتر برای ۱ روز ذخیره شد");
  }

  function applySavedFilter(sf: SavedFilter) {
    if (!isSavedFilterAlive(sf)) {
      const next = persistSavedFilters(savedFilters.filter((s) => s.id !== sf.id));
      setSavedFilters(next);
      toast.error("این فیلتر منقضی شده است");
      return;
    }
    setFilter({ ...DEFAULT_FILTER, ...sf.filter });
    void runSearch({ ...DEFAULT_FILTER, ...sf.filter });
    toast.success(`فیلتر «${sf.name}» اعمال شد`);
  }

  function deleteSavedFilter(id: string) {
    // Drop from UI state, cookie, and localStorage in one pass.
    const remaining = savedFilters.filter((s) => s.id !== id);
    const next = persistSavedFilters(remaining);
    setSavedFilters(next);

    // Extra safety: if cookie still contains this id, force-clear/rewrite.
    try {
      const stillInCookie = parseSavedList(readCookie(FILTER_COOKIE)).some((s) => s.id === id);
      if (stillInCookie) {
        persistSavedFilters(parseSavedList(readCookie(FILTER_COOKIE)).filter((s) => s.id !== id));
      }
    } catch {
      clearCookie(FILTER_COOKIE);
    }

    toast.success(next.length === 0 ? "همه فیلترها پاک شد" : "فیلتر حذف شد");
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "جستجوی هوشمند" },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="جستجوی هوشمند املاک"
        description="جستجوی پیشرفته بر اساس مشخصات ملک برای مشاوران و دفاتر املاک"
        breadcrumbs={breadcrumbs}
      />

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* Filter sidebar */}
        <div className="space-y-4">
          <Card className="p-4">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold">
                <SlidersHorizontalIcon className="h-4 w-4" />
                فیلترهای مشخصات
                {activeCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {activeCount}
                  </Badge>
                )}
              </h3>
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                پاک کردن
              </button>
            </div>

            <div className="space-y-4">
              <FilterSection title="موقعیت">
                <FilterSelect
                  label="استان"
                  value={filter.province}
                  onChange={(v) => update("province", v)}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                  ]}
                />
                <FilterSelect
                  label="شهر"
                  value={filter.city}
                  onChange={(v) => update("city", v)}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...cities.map((c) => ({ value: c, label: c })),
                  ]}
                />
                <div className="space-y-1">
                  <label className="text-xs font-medium text-muted-foreground">محله / منطقه</label>
                  <Input
                    value={filter.district === "ALL" ? "" : filter.district}
                    onChange={(e) => update("district", e.target.value || "ALL")}
                    placeholder="مثلاً سعادت‌آباد"
                  />
                </div>
                <FilterSelect
                  label="حومه / روستا"
                  value={filter.suburb}
                  onChange={(v) => update("suburb", v)}
                  options={[
                    { value: "ALL", label: "همه" },
                    { value: SUBURB_URBAN_FILTER, label: SUBURB_URBAN_LABEL },
                    ...SUBURB_KIND_VALUES.map((v) => ({ value: v, label: v })),
                  ]}
                />
              </FilterSection>

              <FilterSection title="نوع معامله و ملک">
                <FilterSelect
                  label="نوع معامله"
                  value={filter.dealType}
                  onChange={(v) => update("dealType", v as SmartFilter["dealType"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(DealType).map((t) => ({
                      value: t,
                      label: DEAL_TYPE_LABELS[t],
                    })),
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
                  label="کاربری"
                  value={filter.usageType}
                  onChange={(v) => update("usageType", v as SmartFilter["usageType"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(UsageType).map((t) => ({
                      value: t,
                      label: USAGE_TYPE_LABELS[t],
                    })),
                  ]}
                />
                <FilterSelect
                  label="وضعیت فایل"
                  value={filter.status}
                  onChange={(v) => update("status", v as SmartFilter["status"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(PropertyStatus).map((s) => ({
                      value: s,
                      label: PROPERTY_STATUS_LABELS[s],
                    })),
                  ]}
                />
              </FilterSection>

              <FilterSection title="ابعاد و قیمت">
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
                    <GroupedNumberInput
                      value={filter.minPrice}
                      onChange={(v) => update("minPrice", v)}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">حداکثر قیمت</label>
                    <GroupedNumberInput
                      value={filter.maxPrice}
                      onChange={(v) => update("maxPrice", v)}
                      placeholder="∞"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">حداقل متراژ</label>
                    <GroupedNumberInput
                      value={filter.minArea}
                      onChange={(v) => update("minArea", v)}
                      placeholder="0"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">حداکثر متراژ</label>
                    <GroupedNumberInput
                      value={filter.maxArea}
                      onChange={(v) => update("maxArea", v)}
                      placeholder="∞"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">از طبقه</label>
                    <Input
                      type="number"
                      value={filter.minFloor}
                      onChange={(e) => update("minFloor", e.target.value)}
                      placeholder="—"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-muted-foreground">تا طبقه</label>
                    <Input
                      type="number"
                      value={filter.maxFloor}
                      onChange={(e) => update("maxFloor", e.target.value)}
                      placeholder="—"
                    />
                  </div>
                </div>
              </FilterSection>

              <FilterSection title="جزئیات ساختمان">
                <FilterSelect
                  label="سال ساخت"
                  value={filter.buildingAge}
                  onChange={(v) => update("buildingAge", v as SmartFilter["buildingAge"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...buildingYearOptions(BUILDING_YEAR_SPAN).map((year) => ({
                      value: year,
                      label: toPersianDigits(year),
                    })),
                  ]}
                />
                <FilterSelect
                  label="سبک معماری"
                  value={filter.architectureStyle}
                  onChange={(v) =>
                    update("architectureStyle", v as SmartFilter["architectureStyle"])
                  }
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(ArchitectureStyle).map((t) => ({
                      value: t,
                      label: ARCHITECTURE_STYLE_LABELS[t],
                    })),
                  ]}
                />
                <FilterSelect
                  label="نوع پارکینگ"
                  value={filter.parkingType}
                  onChange={(v) => update("parkingType", v as SmartFilter["parkingType"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(ParkingType).map((t) => ({
                      value: t,
                      label: PARKING_TYPE_LABELS[t],
                    })),
                  ]}
                />
                <FilterSelect
                  label="وضعیت ملک"
                  value={filter.propertyCondition}
                  onChange={(v) =>
                    update("propertyCondition", v as SmartFilter["propertyCondition"])
                  }
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(PropertyCondition).map((t) => ({
                      value: t,
                      label: PROPERTY_CONDITION_LABELS[t],
                    })),
                  ]}
                />
                <FilterSelect
                  label="جهت واحد"
                  value={filter.unitPosition}
                  onChange={(v) => update("unitPosition", v as SmartFilter["unitPosition"])}
                  options={[
                    { value: "ALL", label: "همه" },
                    ...Object.values(UnitPosition).map((t) => ({
                      value: t,
                      label: UNIT_POSITION_LABELS[t],
                    })),
                  ]}
                />
              </FilterSection>

              <div className="space-y-2 border-t pt-3">
                <ToggleRow
                  label="پارکینگ"
                  checked={filter.parking}
                  onChange={(v) => update("parking", v)}
                />
                <ToggleRow
                  label="آسانسور"
                  checked={filter.elevator}
                  onChange={(v) => update("elevator", v)}
                />
                <ToggleRow
                  label="انباری"
                  checked={filter.warehouse}
                  onChange={(v) => update("warehouse", v)}
                />
              </div>

              <Button onClick={() => void runSearch()} disabled={loading} className="w-full">
                <SearchIcon className="h-4 w-4" />
                {loading ? "در حال جستجو..." : "جستجو"}
              </Button>

              <Button variant="outline" className="w-full" onClick={handleSaveFilter}>
                <BookmarkIcon className="h-4 w-4" />
                ذخیره فیلتر (۱ روز)
              </Button>
              <p className="text-center text-[11px] text-muted-foreground">
                با یک کلیک ذخیره می‌شود و تا ۲۴ ساعت معتبر است.
              </p>
            </div>
          </Card>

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
                      type="button"
                      onClick={() => applySavedFilter(sf)}
                      className="flex-1 truncate rounded-md px-2 py-1.5 text-right text-sm hover:bg-muted"
                    >
                      <span className="block truncate">{sf.name}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        {remainingLabel(sf.expiresAt)}
                      </span>
                    </button>
                    <button
                      type="button"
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

          {recentSearches.length > 0 && (
            <Card className="p-4">
              <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold">
                <ClockIcon className="h-4 w-4" />
                جستجوهای اخیر
              </h4>
              <div className="space-y-1">
                {recentSearches.map((s, i) => (
                  <div
                    key={`${s}-${i}`}
                    className="truncate rounded-md px-2 py-1 text-sm text-muted-foreground"
                  >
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
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {loading ? "در حال جستجو..." : `${results.length} ملک یافت شد`}
              </p>
              <SelectField
                value={sortBy}
                onValueChange={(v) => {
                  const next = v as SortKey;
                  setSortBy(next);
                  if (hasSearched) {
                    setResults((prev) => sortProperties(prev, next));
                  }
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
              description="فیلترهای مشخصات ملک را انتخاب کنید و دکمه جستجو را بزنید."
            />
          ) : loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10"
                >
                  <div className="aspect-[4/3] animate-pulse bg-muted/60" />
                  <div className="space-y-2 p-3">
                    <div className="h-4 w-3/4 animate-pulse rounded bg-muted/50" />
                    <div className="h-3 w-1/2 animate-pulse rounded bg-muted/40" />
                    <div className="h-8 animate-pulse rounded bg-muted/40" />
                  </div>
                </div>
              ))}
            </div>
          ) : results.length === 0 ? (
            <EmptyState
              icon={Building2Icon}
              title="نتیجه‌ای یافت نشد"
              description="فیلترها را تغییر دهید و دوباره جستجو کنید."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((property, idx) => {
                const consultant = users.find((u) => u.id === property.consultantId);
                return (
                  <Link key={property.id} href={`/properties/${property.id}`} className="block">
                    <PropertyCard
                      property={property}
                      consultant={consultant}
                      index={idx}
                      className="h-full"
                    />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function toLatinDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - "۰".charCodeAt(0)))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - "٠".charCodeAt(0)));
}

/** Digits-only string from a grouped / Persian / Arabic-indic input. */
function parseGroupedDigits(raw: string): string {
  return toLatinDigits(raw).replace(/\D/g, "");
}

/** Display digits with thousand separators (e.g. 6,000,000,000). */
function formatGroupedDigits(digits: string): string {
  if (!digits) return "";
  const n = Number(digits);
  if (!Number.isFinite(n)) return "";
  return Math.trunc(n).toLocaleString("en-US");
}

function GroupedNumberInput({
  value,
  onChange,
  placeholder,
}: {
  /** Raw digits-only value stored in filter state. */
  value: string;
  onChange: (digits: string) => void;
  placeholder?: string;
}) {
  return (
    <Input
      type="text"
      inputMode="numeric"
      autoComplete="off"
      dir="ltr"
      className="text-left"
      value={formatGroupedDigits(value)}
      onChange={(e) => onChange(parseGroupedDigits(e.target.value))}
      placeholder={placeholder}
    />
  );
}

function FilterSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-3 border-t pt-3 first:border-t-0 first:pt-0">
      <p className="text-[11px] font-semibold tracking-wide text-muted-foreground">{title}</p>
      {children}
    </div>
  );
}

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
