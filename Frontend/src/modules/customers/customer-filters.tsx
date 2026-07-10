"use client";

/**
 * AMLAK CRM — Customer Filters
 * ----------------------------
 * Collapsible advanced-filter panel for the customer list. Maintains a local
 * draft of the filter values so the user can compose several filters and then
 * "Apply" them in one shot (mirroring the UX in the spec). Updates flow into
 * the customer store via `setFilters`.
 *
 * The number of currently-active filters is exposed through an "active count"
 * badge rendered by the parent via the `activeCount` prop pattern.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilterXIcon } from "lucide-react";

import {
  CUSTOMER_TYPE_LABELS,
  FOLLOW_UP_STATUS_COLORS,
  FOLLOW_UP_STATUS_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import { CustomerType, FollowUpStatus, type User } from "@/types";
import { type CustomerFilters, useCustomerStore } from "@/store/customer-store";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const SENTINEL = "__all__";

export interface CustomerFiltersProps {
  consultants: User[];
  /** Controlled open state of the collapsible panel. */
  open: boolean;
  /** Called when the user collapses the panel. */
  onClose: () => void;
}

export function CustomerFilters({ consultants, open, onClose }: CustomerFiltersProps) {
  const storeFilters = useCustomerStore((s) => s.filters);
  const setFilters = useCustomerStore((s) => s.setFilters);

  // Local draft so "Apply" is explicit.
  const [draft, setDraft] = React.useState<CustomerFilters>(storeFilters);

  React.useEffect(() => {
    setDraft(storeFilters);
  }, [storeFilters]);

  const update = (patch: Partial<CustomerFilters>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const handleApply = () => {
    setFilters(draft);
    onClose();
  };

  const handleReset = () => {
    const cleared: CustomerFilters = {};
    setDraft(cleared);
    setFilters(cleared);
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
          <div className="grid grid-cols-1 gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-3">
            {/* Customer type */}
            <FilterField label="نوع مشتری">
              <Select
                value={draft.customerType ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    customerType: v === SENTINEL ? undefined : (v as CustomerType),
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه انواع" },
                  ...Object.values(CustomerType).map((t) => ({
                    value: t,
                    label: CUSTOMER_TYPE_LABELS[t],
                  })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="همه انواع" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه انواع</SelectItem>
                  {Object.values(CustomerType).map((t) => (
                    <SelectItem key={t} value={t}>
                      {CUSTOMER_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            {/* Follow-up status */}
            <FilterField label="Follow-up Status">
              <Select
                value={draft.followUpStatus ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    followUpStatus:
                      v === SENTINEL ? undefined : (v as FollowUpStatus),
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه وضعیت‌ها" },
                  ...Object.values(FollowUpStatus).map((s) => ({
                    value: s,
                    label: FOLLOW_UP_STATUS_LABELS[s],
                  })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="همه وضعیت‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه وضعیت‌ها</SelectItem>
                  {Object.values(FollowUpStatus).map((s) => (
                    <SelectItem key={s} value={s}>
                      {FOLLOW_UP_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

            {/* Assigned consultant */}
            <FilterField label="مشاور مسئول">
              <Select
                value={draft.assignedConsultantId ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    assignedConsultantId:
                      v === SENTINEL || v == null ? undefined : v,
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

            <div className="flex items-end justify-end gap-2 md:col-span-3">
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
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

/**
 * Compute the number of active filters for a given filter object — used by the
 * parent to render the "active count" badge on the filter toggle button.
 */
export function countActiveFilters(filters: CustomerFilters): number {
  return Object.values(filters).filter(
    (v) => v !== undefined && v !== null && v !== "",
  ).length;
}

/** Small badge rendering the active-filter count (or nothing when zero). */
export function ActiveFilterBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Badge variant="secondary" className="ml-1">
      {count}
    </Badge>
  );
}

/** Re-export so the colors map can be reused for status pills if needed. */
export { FOLLOW_UP_STATUS_COLORS };
