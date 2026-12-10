"use client";

/**
 * AMLAK CRM — Property Filters
 * -----------------------------
 * Collapsible advanced-filter panel for the property list. Maintains a local
 * draft so the user can compose several filters and then "Apply" them in one
 * shot. Updates flow into the property store via `setAdvancedFilters`.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilterXIcon, SlidersHorizontalIcon, XIcon } from "lucide-react";

import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  SELECTABLE_PROPERTY_TYPES,
  USAGE_TYPE_LABELS,
  USER_ROLE_LABELS,
  IRAN_PROVINCE_NAMES,
  getCitiesForProvince,
} from "@/constants";
import {
  PropertyStatus,
  PropertyType,
  UsageType,
  type User,
} from "@/types";
import type { PropertySearchFilters } from "@/services/property-service";
import { usePropertyStore } from "@/store/property-store";
import { formatCompact } from "@/utils/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SENTINEL = "__all__";
const ROOM_OPTIONS = [1, 2, 3, 4] as const;

export interface PropertyFiltersProps {
  consultants: User[];
  /** Controlled open state of the collapsible panel. */
  open: boolean;
  /** Called when the user collapses the panel. */
  onClose: () => void;
}

export function PropertyFilters({
  consultants,
  open,
  onClose,
}: PropertyFiltersProps) {
  const storeFilters = usePropertyStore((s) => s.advancedFilters);
  const setAdvancedFilters = usePropertyStore((s) => s.setAdvancedFilters);

  const [draft, setDraft] = React.useState<PropertySearchFilters>(storeFilters);

  React.useEffect(() => {
    setDraft(storeFilters);
  }, [storeFilters]);

  const update = (patch: Partial<PropertySearchFilters>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const cities = React.useMemo(
    () => (draft.province ? getCitiesForProvince(draft.province) : []),
    [draft.province],
  );

  const handleApply = () => {
    setAdvancedFilters(draft);
    onClose();
  };

  const handleReset = () => {
    const cleared: PropertySearchFilters = {};
    setDraft(cleared);
    setAdvancedFilters(cleared);
  };

  const hasDraftChanges = React.useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(storeFilters),
    [draft, storeFilters],
  );

  if (!open) return null;

  return (
    <AnimatePresence initial={false}>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.15 }}
        className="space-y-4 border-t border-border/60 bg-muted/20 px-4 py-4"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-2">
            <div className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <SlidersHorizontalIcon className="size-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">فیلتر پیشرفته</p>
              <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-muted-foreground">
                شرایط را انتخاب کنید و «اعمال فیلترها» را بزنید تا لیست به‌روز شود.
                تا آن لحظه فقط پیش‌نویس است و روی جدول تأثیر نمی‌گذارد.
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            <XIcon />
            بستن
          </Button>
        </div>

        <FilterSection title="موقعیت">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <FilterField label="استان">
              <Select
                value={draft.province ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    province: v === SENTINEL || v == null ? undefined : v,
                    city: undefined,
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه استان‌ها" },
                  ...IRAN_PROVINCE_NAMES.map((p) => ({ value: p, label: p })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="همه استان‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه استان‌ها</SelectItem>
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
                value={draft.city ?? SENTINEL}
                onValueChange={(v) =>
                  update({ city: v === SENTINEL || v == null ? undefined : v })
                }
                disabled={!draft.province}
                items={[
                  {
                    value: SENTINEL,
                    label: draft.province ? "همه شهرها" : "ابتدا استان را انتخاب کنید",
                  },
                  ...cities.map((c) => ({ value: c, label: c })),
                ]}
              >
                <SelectTrigger className="w-full" disabled={!draft.province}>
                  <SelectValue
                    placeholder={
                      draft.province ? "همه شهرها" : "ابتدا استان را انتخاب کنید"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>
                    {draft.province ? "همه شهرها" : "ابتدا استان را انتخاب کنید"}
                  </SelectItem>
                  {cities.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            <FilterField label="منطقه">
              <Input
                placeholder="نام منطقه / محله"
                value={draft.district ?? ""}
                onChange={(e) =>
                  update({
                    district: e.target.value.trim() === "" ? undefined : e.target.value,
                  })
                }
              />
            </FilterField>
          </div>
        </FilterSection>

        <FilterSection title="مشخصات ملک">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <FilterField label="نوع ملک">
              <Select
                value={draft.propertyType ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    propertyType:
                      v === SENTINEL ? undefined : (v as PropertyType),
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
                      v === SENTINEL ? undefined : (v as UsageType),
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

            <FilterField label="وضعیت">
              <Select
                value={draft.status ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    status:
                      v === SENTINEL ? undefined : (v as PropertyStatus),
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

            <FilterField label="پیش‌فروش">
              <div className="flex h-9 items-center justify-between gap-3 rounded-md border border-input bg-transparent px-3">
                <span className="text-sm text-muted-foreground">فقط پیش‌فروش</span>
                <Switch
                  checked={draft.dealType === "PRE_SALE"}
                  onCheckedChange={(checked) =>
                    update({
                      dealType: checked ? "PRE_SALE" : undefined,
                    })
                  }
                />
              </div>
            </FilterField>

            <FilterField label="تعداد اتاق">
              <Select
                value={
                  draft.rooms !== undefined ? String(draft.rooms) : SENTINEL
                }
                onValueChange={(v) =>
                  update({
                    rooms:
                      v === SENTINEL
                        ? undefined
                        : v === "4"
                          ? 4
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

            <FilterField label="مشاور">
              <Select
                value={draft.consultantId ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    consultantId: v === SENTINEL || v == null ? undefined : v,
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه مشاوران" },
                  ...consultants.map((u) => ({
                    value: u.id,
                    label: `${u.name} (${USER_ROLE_LABELS[u.role]})`,
                  })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="همه مشاوران" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه مشاوران</SelectItem>
                  {consultants.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.name} ({USER_ROLE_LABELS[u.role]})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>
          </div>
        </FilterSection>

        <FilterSection title="قیمت و متراژ">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FilterField label="کمترین قیمت (حداقل)">
              <NumberInput
                allowDecimal
                groupThousands
                placeholder="0"
                value={draft.minPrice ?? ""}
                onChange={(e) =>
                  update({
                    minPrice: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>
            <FilterField label="بیشترین قیمت (حداکثر)">
              <NumberInput
                allowDecimal
                groupThousands
                placeholder="∞"
                value={draft.maxPrice ?? ""}
                onChange={(e) =>
                  update({
                    maxPrice: e.target.value === "" ? undefined : Number(e.target.value),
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
                    minArea: e.target.value === "" ? undefined : Number(e.target.value),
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
                    maxArea: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>
            <FilterField label="حداقل رهن">
              <NumberInput
                allowDecimal
                groupThousands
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
                groupThousands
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
                groupThousands
                placeholder="0"
                value={draft.minRent ?? ""}
                onChange={(e) =>
                  update({
                    minRent: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>
            <FilterField label="حداکثر اجاره">
              <NumberInput
                allowDecimal
                groupThousands
                placeholder="∞"
                value={draft.maxRent ?? ""}
                onChange={(e) =>
                  update({
                    maxRent: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>
          </div>
        </FilterSection>

        <FilterSection title="امکانات">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <AmenityToggle
              label="پارکینگ"
              checked={Boolean(draft.parking)}
              onCheckedChange={(c) => update({ parking: c ? true : undefined })}
            />
            <AmenityToggle
              label="آسانسور"
              checked={Boolean(draft.elevator)}
              onCheckedChange={(c) => update({ elevator: c ? true : undefined })}
            />
            <AmenityToggle
              label="انباری"
              checked={Boolean(draft.warehouse)}
              onCheckedChange={(c) => update({ warehouse: c ? true : undefined })}
            />
          </div>
        </FilterSection>

        <Separator />

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          {hasDraftChanges ? (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              تغییرات ذخیره نشده — برای اعمال روی لیست «اعمال فیلترها» را بزنید.
            </p>
          ) : (
            <span className="hidden sm:block" aria-hidden />
          )}
          <div className="flex flex-wrap items-center justify-end gap-2 [&>button]:flex-1 sm:[&>button]:flex-initial">
            <Button type="button" variant="outline" onClick={handleReset}>
              <FilterXIcon />
              پاک کردن همه
            </Button>
            <Button type="button" onClick={handleApply}>
              اعمال فیلترها
            </Button>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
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
    <section className="space-y-3">
      <h3 className="text-xs font-semibold text-muted-foreground">{title}</h3>
      {children}
    </section>
  );
}

function AmenityToggle({
  label,
  checked,
  onCheckedChange,
}: {
  label: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border/60 bg-card px-3 py-2.5">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <Switch size="sm" checked={checked} onCheckedChange={onCheckedChange} />
    </div>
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
      <label className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      {children}
    </div>
  );
}

/**
 * Compute the number of active filters for a given filter object — used by the
 * parent to render the "active count" badge on the filter toggle button.
 */
export function countActivePropertyFilters(
  filters: PropertySearchFilters,
): number {
  return Object.entries(filters).filter(([, v]) => {
    if (v === undefined || v === null || v === "") return false;
    return true;
  }).length;
}

/** Small badge rendering the active-filter count (or nothing when zero). */
export function ActivePropertyFilterBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Badge variant="secondary" className="ms-1">
      {count}
    </Badge>
  );
}

export type PropertyFilterChip = {
  field: keyof PropertySearchFilters;
  label: string;
};

export function getPropertyFilterChips(
  filters: PropertySearchFilters,
  consultants: User[],
): PropertyFilterChip[] {
  const chips: PropertyFilterChip[] = [];
  const consultantName = (id: string) =>
    consultants.find((u) => u.id === id)?.name ?? "مشاور";

  if (filters.province) {
    chips.push({ field: "province", label: `استان: ${filters.province}` });
  }
  if (filters.city) {
    chips.push({ field: "city", label: `شهر: ${filters.city}` });
  }
  if (filters.district) {
    chips.push({ field: "district", label: `منطقه: ${filters.district}` });
  }
  if (filters.propertyType) {
    chips.push({
      field: "propertyType",
      label: `نوع: ${PROPERTY_TYPE_LABELS[filters.propertyType]}`,
    });
  }
  if (filters.usageType) {
    chips.push({
      field: "usageType",
      label: `کاربری: ${USAGE_TYPE_LABELS[filters.usageType]}`,
    });
  }
  if (filters.status) {
    chips.push({
      field: "status",
      label: `وضعیت: ${PROPERTY_STATUS_LABELS[filters.status]}`,
    });
  }
  if (filters.dealType === "PRE_SALE") {
    chips.push({ field: "dealType", label: "فقط پیش‌فروش" });
  }
  if (filters.rooms !== undefined) {
    chips.push({
      field: "rooms",
      label:
        filters.rooms === 4 ? "اتاق: ۴ به بالا" : `اتاق: ${filters.rooms}`,
    });
  }
  if (filters.consultantId) {
    chips.push({
      field: "consultantId",
      label: `مشاور: ${consultantName(filters.consultantId)}`,
    });
  }
  if (filters.minPrice !== undefined) {
    chips.push({
      field: "minPrice",
      label: `کمترین قیمت: ${formatCompact(filters.minPrice)} تومان`,
    });
  }
  if (filters.maxPrice !== undefined) {
    chips.push({
      field: "maxPrice",
      label: `بیشترین قیمت: ${formatCompact(filters.maxPrice)} تومان`,
    });
  }
  if (filters.minMortgage !== undefined) {
    chips.push({
      field: "minMortgage",
      label: `حداقل رهن: ${formatCompact(filters.minMortgage)}`,
    });
  }
  if (filters.maxMortgage !== undefined) {
    chips.push({
      field: "maxMortgage",
      label: `حداکثر رهن: ${formatCompact(filters.maxMortgage)}`,
    });
  }
  if (filters.minRent !== undefined) {
    chips.push({
      field: "minRent",
      label: `حداقل اجاره: ${formatCompact(filters.minRent)}`,
    });
  }
  if (filters.maxRent !== undefined) {
    chips.push({
      field: "maxRent",
      label: `حداکثر اجاره: ${formatCompact(filters.maxRent)}`,
    });
  }
  if (filters.minArea !== undefined) {
    chips.push({
      field: "minArea",
      label: `حداقل متراژ: ${formatCompact(filters.minArea)} m²`,
    });
  }
  if (filters.maxArea !== undefined) {
    chips.push({
      field: "maxArea",
      label: `حداکثر متراژ: ${formatCompact(filters.maxArea)} m²`,
    });
  }
  if (filters.parking) {
    chips.push({ field: "parking", label: "پارکینگ" });
  }
  if (filters.elevator) {
    chips.push({ field: "elevator", label: "آسانسور" });
  }
  if (filters.warehouse) {
    chips.push({ field: "warehouse", label: "انباری" });
  }
  return chips;
}

export interface PropertyActiveFilterChipsProps {
  filters: PropertySearchFilters;
  consultants: User[];
  search?: string;
  onUpdateFilters: (next: PropertySearchFilters) => void;
  onClearSearch?: () => void;
}

/** Removable chips for filters (and optional search) applied to the list. */
export function PropertyActiveFilterChips({
  filters,
  consultants,
  search,
  onUpdateFilters,
  onClearSearch,
}: PropertyActiveFilterChipsProps) {
  const chips = getPropertyFilterChips(filters, consultants);
  const hasSearch = Boolean(search?.trim());
  if (chips.length === 0 && !hasSearch) return null;

  const removeChip = (field: keyof PropertySearchFilters) => {
    const next = { ...filters };
    delete next[field];
    if (field === "province") delete next.city;
    onUpdateFilters(next);
  };

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
      <span className="text-xs font-medium text-muted-foreground">فیلتر فعال:</span>
      {hasSearch ? (
        <Badge variant="secondary" className="gap-1 pe-1 font-normal">
          جستجو: «{search}»
          {onClearSearch ? (
            <button
              type="button"
              className="rounded-sm p-0.5 hover:bg-muted"
              aria-label="حذف جستجو"
              onClick={onClearSearch}
            >
              <XIcon className="size-3" />
            </button>
          ) : null}
        </Badge>
      ) : null}
      {chips.map((chip) => (
        <Badge key={chip.field} variant="secondary" className="gap-1 pe-1 font-normal">
          {chip.label}
          <button
            type="button"
            className="rounded-sm p-0.5 hover:bg-muted"
            aria-label={`حذف ${chip.label}`}
            onClick={() => removeChip(chip.field)}
          >
            <XIcon className="size-3" />
          </button>
        </Badge>
      ))}
      {chips.length > 0 ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="md:h-7 text-xs"
          onClick={() => onUpdateFilters({})}
        >
          پاک کردن همه فیلترها
        </Button>
      ) : null}
    </div>
  );
}
