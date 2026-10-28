"use client";

/**
 * Modal filters for the property map — province, city, status, type, price, rooms, area.
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { FilterXIcon } from "lucide-react";

import {
  IRAN_PROVINCE_NAMES,
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USAGE_TYPE_LABELS,
  getCitiesForProvince,
} from "@/constants";
import { PropertyStatus, PropertyType, UsageType } from "@/types";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const MAP_FILTER_ALL = "ALL";

export interface MapFilters {
  province: string;
  city: string;
  status?: PropertyStatus;
  propertyType?: PropertyType;
  usageType?: UsageType;
  minPrice?: number;
  maxPrice?: number;
  minMortgage?: number;
  maxMortgage?: number;
  minRent?: number;
  maxRent?: number;
  rooms?: number;
  minArea?: number;
  maxArea?: number;
}

export const DEFAULT_MAP_FILTERS: MapFilters = {
  province: MAP_FILTER_ALL,
  city: MAP_FILTER_ALL,
};

const SENTINEL = "__all__";
const ROOM_OPTIONS = [1, 2, 3, 4] as const;

export interface MapFiltersDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: MapFilters;
  onApply: (filters: MapFilters) => void;
}

export function MapFiltersDialog({
  open,
  onOpenChange,
  value,
  onApply,
}: MapFiltersDialogProps) {
  const [draft, setDraft] = React.useState<MapFilters>(value);

  React.useEffect(() => {
    if (open) setDraft(value);
  }, [open, value]);

  const cities = React.useMemo(
    () =>
      draft.province !== MAP_FILTER_ALL
        ? getCitiesForProvince(draft.province)
        : [],
    [draft.province],
  );

  const update = (patch: Partial<MapFilters>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const handleReset = () => {
    setDraft(DEFAULT_MAP_FILTERS);
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="max-h-[min(76vh,calc(100dvh-7.5rem))] overflow-y-auto sm:max-w-lg">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>فیلتر نقشه</ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            املاک نمایش‌داده‌شده روی نقشه را محدود کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FilterField label="استان">
            <Select
              value={draft.province}
              onValueChange={(v) =>
                update({
                  province: v ?? MAP_FILTER_ALL,
                  city: MAP_FILTER_ALL,
                })
              }
              items={[
                { value: MAP_FILTER_ALL, label: "همه استان‌ها" },
                ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="همه استان‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={MAP_FILTER_ALL}>همه استان‌ها</SelectItem>
                {IRAN_PROVINCE_NAMES.map((p) => (
                  <SelectItem key={p} value={p}>
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="شهر">
            <Select
              value={draft.city}
              onValueChange={(v) =>
                update({ city: v ?? MAP_FILTER_ALL })
              }
              disabled={draft.province === MAP_FILTER_ALL}
              items={[
                {
                  value: MAP_FILTER_ALL,
                  label:
                    draft.province === MAP_FILTER_ALL
                      ? "ابتدا استان را انتخاب کنید"
                      : "همه شهرها",
                },
                ...cities.map((c) => ({ value: c, label: c })),
              ]}
            >
              <SelectTrigger
                className="w-full"
                disabled={draft.province === MAP_FILTER_ALL}
              >
                <SelectValue
                  placeholder={
                    draft.province === MAP_FILTER_ALL
                      ? "ابتدا استان را انتخاب کنید"
                      : "همه شهرها"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={MAP_FILTER_ALL}>
                  {draft.province === MAP_FILTER_ALL
                    ? "ابتدا استان را انتخاب کنید"
                    : "همه شهرها"}
                </SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="وضعیت">
            <Select
              value={draft.status ?? SENTINEL}
              onValueChange={(v) =>
                update({
                  status:
                    v === SENTINEL || v == null
                      ? undefined
                      : (v as PropertyStatus),
                })
              }
              items={[
                { value: SENTINEL, label: "همه وضعیت‌ها" },
                ...Object.values(PropertyStatus).map((s) => ({
                  value: s,
                  label: PROPERTY_STATUS_LABELS[s],
                })),
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="همه وضعیت‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL}>همه وضعیت‌ها</SelectItem>
                {Object.values(PropertyStatus).map((s) => (
                  <SelectItem key={s} value={s}>
                    {PROPERTY_STATUS_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="نوع ملک">
            <Select
              value={draft.propertyType ?? SENTINEL}
              onValueChange={(v) =>
                update({
                  propertyType:
                    v === SENTINEL || v == null
                      ? undefined
                      : (v as PropertyType),
                })
              }
              items={[
                { value: SENTINEL, label: "همه انواع" },
                ...SELECTABLE_PROPERTY_TYPES.map((t) => ({
                  value: t,
                  label: PROPERTY_TYPE_LABELS[t],
                })),
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="همه انواع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL}>همه انواع</SelectItem>
                {SELECTABLE_PROPERTY_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {PROPERTY_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="کاربری">
            <Select
              value={draft.usageType ?? SENTINEL}
              onValueChange={(v) =>
                update({
                  usageType:
                    v === SENTINEL || v == null
                      ? undefined
                      : (v as UsageType),
                })
              }
              items={[
                { value: SENTINEL, label: "همه کاربری‌ها" },
                ...Object.values(UsageType).map((t) => ({
                  value: t,
                  label: USAGE_TYPE_LABELS[t],
                })),
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="همه کاربری‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL}>همه کاربری‌ها</SelectItem>
                {Object.values(UsageType).map((t) => (
                  <SelectItem key={t} value={t}>
                    {USAGE_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <FilterField label="تعداد اتاق">
            <Select
              value={
                draft.rooms !== undefined ? String(draft.rooms) : SENTINEL
              }
              onValueChange={(v) =>
                update({
                  rooms:
                    v === SENTINEL || v == null
                      ? undefined
                      : Number(v),
                })
              }
              items={[
                { value: SENTINEL, label: "هر تعداد" },
                ...ROOM_OPTIONS.map((r) => ({
                  value: String(r),
                  label: r === 4 ? "۴ به بالا" : String(r),
                })),
              ]}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="هر تعداد" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SENTINEL}>هر تعداد</SelectItem>
                {ROOM_OPTIONS.map((r) => (
                  <SelectItem key={r} value={String(r)}>
                    {r === 4 ? "۴ به بالا" : r}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FilterField>

          <div className="hidden sm:block" aria-hidden />

          <FilterField label="حداقل قیمت">
            <NumberInput
              allowDecimal
              placeholder="0"
              value={draft.minPrice ?? ""}
              onChange={(e) =>
                update({
                  minPrice:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>
          <FilterField label="حداکثر قیمت">
            <NumberInput
              allowDecimal
              placeholder="∞"
              value={draft.maxPrice ?? ""}
              onChange={(e) =>
                update({
                  maxPrice:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>

          <FilterField label="حداقل رهن">
            <NumberInput
              allowDecimal
              placeholder="0"
              value={draft.minMortgage ?? ""}
              onChange={(e) =>
                update({
                  minMortgage:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>
          <FilterField label="حداکثر رهن">
            <NumberInput
              allowDecimal
              placeholder="∞"
              value={draft.maxMortgage ?? ""}
              onChange={(e) =>
                update({
                  maxMortgage:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>

          <FilterField label="حداقل اجاره">
            <NumberInput
              allowDecimal
              placeholder="0"
              value={draft.minRent ?? ""}
              onChange={(e) =>
                update({
                  minRent:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>
          <FilterField label="حداکثر اجاره">
            <NumberInput
              allowDecimal
              placeholder="∞"
              value={draft.maxRent ?? ""}
              onChange={(e) =>
                update({
                  maxRent:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>

          <FilterField label="حداقل متراژ (م²)">
            <NumberInput
              allowDecimal
              placeholder="0"
              value={draft.minArea ?? ""}
              onChange={(e) =>
                update({
                  minArea:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>
          <FilterField label="حداکثر متراژ (م²)">
            <NumberInput
              allowDecimal
              placeholder="∞"
              value={draft.maxArea ?? ""}
              onChange={(e) =>
                update({
                  maxArea:
                    e.target.value === "" ? undefined : Number(e.target.value),
                })
              }
            />
          </FilterField>
        </div>

        <ResponsiveDialogFooter>
          <Button type="button" variant="outline" onClick={handleReset}>
            <FilterXIcon />
            بازنشانی
          </Button>
          <Button type="button" onClick={handleApply}>
            اعمال فیلترها
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}

function FilterField({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

/** Count filters beyond the default province/city «همه». */
export function countActiveMapFilters(filters: MapFilters): number {
  let n = 0;
  if (filters.province && filters.province !== MAP_FILTER_ALL) n += 1;
  if (filters.city && filters.city !== MAP_FILTER_ALL) n += 1;
  if (filters.status) n += 1;
  if (filters.propertyType) n += 1;
  if (filters.usageType) n += 1;
  if (filters.minPrice !== undefined) n += 1;
  if (filters.maxPrice !== undefined) n += 1;
  if (filters.minMortgage !== undefined) n += 1;
  if (filters.maxMortgage !== undefined) n += 1;
  if (filters.minRent !== undefined) n += 1;
  if (filters.maxRent !== undefined) n += 1;
  if (filters.rooms !== undefined) n += 1;
  if (filters.minArea !== undefined) n += 1;
  if (filters.maxArea !== undefined) n += 1;
  return n;
}
