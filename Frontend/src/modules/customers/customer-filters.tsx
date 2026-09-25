"use client";

/**
 * AMLAK CRM — Customer Filters
 * Collapsible filter panel: role, consultant.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FilterXIcon } from "lucide-react";

import { CUSTOMER_ROLE_LABELS, USER_ROLE_LABELS } from "@/constants";
import { CustomerRole, type User } from "@/types";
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
  open: boolean;
  onClose: () => void;
}

export function CustomerFilters({ consultants, open, onClose }: CustomerFiltersProps) {
  const storeFilters = useCustomerStore((s) => s.filters);
  const setFilters = useCustomerStore((s) => s.setFilters);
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
          <div className="grid grid-cols-1 gap-4 rounded-xl bg-card p-4 ring-1 ring-foreground/10 md:grid-cols-2">
            <FilterField label="نقش مشتری">
              <Select
                value={draft.roles ?? SENTINEL}
                onValueChange={(v) =>
                  update({
                    roles: v === SENTINEL ? undefined : (v as CustomerRole),
                  })
                }
                items={[
                  { value: SENTINEL, label: "همه نقش‌ها" },
                  ...Object.values(CustomerRole).map((t) => ({
                    value: t,
                    label: CUSTOMER_ROLE_LABELS[t],
                  })),
                ]}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="همه نقش‌ها" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={SENTINEL}>همه نقش‌ها</SelectItem>
                  {Object.values(CustomerRole).map((t) => (
                    <SelectItem key={t} value={t}>
                      {CUSTOMER_ROLE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FilterField>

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

            <div className="flex items-end justify-end gap-2 md:col-span-2">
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

export function countActiveFilters(filters: CustomerFilters): number {
  return Object.values(filters).filter(
    (v) => v !== undefined && v !== null && v !== "",
  ).length;
}

export function ActiveFilterBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <Badge variant="secondary" className="ml-1">
      {count}
    </Badge>
  );
}
