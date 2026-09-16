"use client";

/**
 * RecentCustomers — Compact list of recently added customers.
 */

import * as React from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";

import { SectionCard, ListSkeleton, EmptyState } from "@/components/shared";
import { CUSTOMER_ROLE_LABELS } from "@/constants";
import type { Customer } from "@/types";
import { getInitials } from "@/utils/format";
import { Badge } from "@/components/ui/badge";

export interface RecentCustomersProps {
  customers: Customer[];
  loading: boolean;
}

const AVATAR_TONES = [
  "badge-info",
  "badge-violet",
  "badge-success",
  "badge-warning",
  "badge-cyan",
];

export function RecentCustomers({ customers, loading }: RecentCustomersProps) {
  return (
    <SectionCard
      title="مشتریان اخیر"
      description="جدیدترین مشتریان افزوده‌شده به سامانه"
      contentClassName="p-0"
    >
      {loading ? (
        <div className="p-4">
          <ListSkeleton items={5} />
        </div>
      ) : customers.length === 0 ? (
        <EmptyState title="هنوز مشتری‌ای ثبت نشده است" description="مشتریان جدید اینجا نمایش داده می‌شوند." />
      ) : (
        <ul className="show-scrollbar max-h-[420px] divide-y divide-border/60 overflow-y-auto overscroll-contain">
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
                    {customer.roles.map((r) => CUSTOMER_ROLE_LABELS[r]).join(" · ")}
                  </p>
                </div>
                <div className="hidden flex-wrap justify-end gap-1 sm:flex">
                  {customer.roles.slice(0, 2).map((role) => (
                    <Badge key={role} variant="outline" className="text-[10px]">
                      {CUSTOMER_ROLE_LABELS[role]}
                    </Badge>
                  ))}
                </div>
                <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
