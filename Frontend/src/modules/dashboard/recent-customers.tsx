"use client";

/**
 * RecentCustomers — Compact list of the 5 most recently added customers.
 * Each row shows initials avatar, name, type badge, follow-up status, and
 * budget, linking through to the customer detail page.
 */

import * as React from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import { SectionCard, StatusBadge, ListSkeleton, EmptyState } from "@/components/shared";
import {
  CUSTOMER_TYPE_LABELS,
  FOLLOW_UP_STATUS_COLORS,
  FOLLOW_UP_STATUS_LABELS,
} from "@/constants";
import type { Customer } from "@/types";
import { formatCompact, getInitials } from "@/utils/format";

export interface RecentCustomersProps {
  customers: Customer[];
  loading: boolean;
}

const AVATAR_TONES = [
  "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",
];

export function RecentCustomers({ customers, loading }: RecentCustomersProps) {
  return (
    <SectionCard
      title="مشتریان اخیر"
      description="جدیدترین سرنخ‌های افزوده‌شده به سامانه"
      contentClassName="p-0"
    >
      {loading ? (
        <div className="p-4">
          <ListSkeleton items={5} />
        </div>
      ) : customers.length === 0 ? (
        <EmptyState title="هنوز مشتری‌ای ثبت نشده است" description="مشتریان جدید اینجا نمایش داده می‌شوند." />
      ) : (
        <ul className="divide-y divide-border/60">
          {customers.map((customer, index) => (
            <li key={customer.id}>
              <Link
                href={`/customers/${customer.id}`}
                className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
              >
                <span
                  className={`flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                    AVATAR_TONES[index % AVATAR_TONES.length]
                  }`}
                >
                  {getInitials(customer.name) || "?"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground">{customer.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {CUSTOMER_TYPE_LABELS[customer.customerType]}
                  </p>
                </div>
                <div className="hidden text-right sm:block">
                  <StatusBadge
                    status={customer.followUpStatus}
                    label={FOLLOW_UP_STATUS_LABELS[customer.followUpStatus]}
                    colorClassName={FOLLOW_UP_STATUS_COLORS[customer.followUpStatus]}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {formatCompact(customer.budget)}
                  </p>
                </div>
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
