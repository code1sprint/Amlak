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
import { FilterXIcon } from "lucide-react";

import {
  PROPERTY_STATUS_LABELS,
  PROPERTY_TYPE_LABELS,
  SUBURB_KIND_VALUES,
  SUBURB_URBAN_FILTER,
  SUBURB_URBAN_LABEL,
  USER_ROLE_LABELS,
  IRAN_PROVINCE_NAMES,
  getCitiesForProvince,
} from "@/constants";
import {
  PropertyStatus,
  PropertyType,
  type User,
} from "@/types";
import type { PropertySearchFilters } from "@/services/property-service";
import { usePropertyStore } from "@/store/property-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
    const cleared: PropertySearchFilters = {
      suburb: SUBURB_URBAN_FILTER,
    };
    setDraft(cleared);
    setAdvancedFilters(cleared);
  };

  return (
    <AnimatePresence initial={false}>
      {open ? (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="grid grid-cols-1 gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-3 lg:grid-cols-4">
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

            <FilterField label="حومه / روستا">
              <Select
                value={draft.suburb ?? SUBURB_URBAN_FILTER}
                onValueChange={(v) =>
                  update({
                    suburb: v == null ? SUBURB_URBAN_FILTER : v,
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه" },
                  { value: SUBURB_URBAN_FILTER, label: SUBURB_URBAN_LABEL },
                  ...SUBURB_KIND_VALUES.map((v) => ({ value: v, label: v })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={SUBURB_URBAN_LABEL} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه</SelectItem>
                  <SelectItem value={SUBURB_URBAN_FILTER}>
                    {SUBURB_URBAN_LABEL}
                  </SelectItem>
                  {SUBURB_KIND_VALUES.map((v) => (
                    <SelectItem key={v} value={v}>
                      {v}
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
                      v === SENTINEL ? undefined : (v as PropertyType),
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه انواع" },
                  ...Object.values(PropertyType).map((t) => ({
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
                  {Object.values(PropertyType).map((t) => (
                    <SelectItem key={t} value={t}>
                      {PROPERTY_TYPE_LABELS[t]}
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

            <FilterField label="حداقل قیمت">
              <Input
                type="number"
                min={0}
                step="any"
                placeholder="0"
                value={draft.minPrice ?? ""}
                onChange={(e) =>
                  update({
                    minPrice: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>
            <FilterField label="حداکثر قیمت">
              <Input
                type="number"
                min={0}
                step="any"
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
              <Input
                type="number"
                min={0}
                step="any"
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
              <Input
                type="number"
                min={0}
                step="any"
                placeholder="∞"
                value={draft.maxArea ?? ""}
                onChange={(e) =>
                  update({
                    maxArea: e.target.value === "" ? undefined : Number(e.target.value),
                  })
                }
              />
            </FilterField>

            {/* Amenity toggles */}
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-1.5">
              <span className="text-xs font-medium text-muted-foreground">پارکینگ</span>
              <Switch
                size="sm"
                checked={Boolean(draft.parking)}
                onCheckedChange={(c) =>
                  update({ parking: c ? true : undefined })
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-1.5">
              <span className="text-xs font-medium text-muted-foreground">آسانسور</span>
              <Switch
                size="sm"
                checked={Boolean(draft.elevator)}
                onCheckedChange={(c) =>
                  update({ elevator: c ? true : undefined })
                }
              />
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-1.5">
              <span className="text-xs font-medium text-muted-foreground">انباری</span>
              <Switch
                size="sm"
                checked={Boolean(draft.warehouse)}
                onCheckedChange={(c) =>
                  update({ warehouse: c ? true : undefined })
                }
              />
            </div>

            <div className="col-span-full flex items-end justify-end gap-2">
              <Button type="button" variant="outline" onClick={handleReset}>
                <FilterXIcon />
                بازنشانی فیلترها
              </Button>
              <Button type="button" onClick={handleApply}>
                اعمال فیلترها
              </Button>
            </div>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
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
  return Object.entries(filters).filter(([key, v]) => {
    if (v === undefined || v === null || v === "") return false;
    // Baseline defaults — not counted as “active”.
    if (key === "suburb" && (v === SUBURB_URBAN_FILTER || v === SENTINEL)) {
      return false;
    }
    return true;
  }).length;
}

/** Small badge rendering the active-filter count (or nothing when zero). */
export function ActivePropertyFilterBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Badge variant="secondary" className="ml-1">
      {count}
    </Badge>
  );
}
