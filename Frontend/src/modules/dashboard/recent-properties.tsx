"use client";

/**
 * RecentProperties — Compact cards for the 4 most recently listed properties.
 * Shows code, title, price, status badge, and city, linking to the detail page.
 */

import * as React from "react";
import Link from "next/link";
import { Building2Icon, MapPinIcon } from "lucide-react";

import { SectionCard, StatusBadge, EmptyState } from "@/components/shared";
import {
  PROPERTY_STATUS_COLORS,
  PROPERTY_STATUS_LABELS,
} from "@/constants";
import type { Property } from "@/types";
import { formatCompact } from "@/utils/format";

export interface RecentPropertiesProps {
  properties: Property[];
  loading: boolean;
}

function PropertySkeleton() {
  return (
    <div className="min-w-0 rounded-xl border border-border/60 bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-16 animate-pulse rounded bg-muted" />
        <div className="h-5 w-20 shrink-0 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-muted" />
      <div className="mt-4 flex items-center justify-between gap-2">
        <div className="h-5 w-20 animate-pulse rounded bg-muted" />
        <div className="h-3 w-16 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

export function RecentProperties({ properties, loading }: RecentPropertiesProps) {
  return (
    <SectionCard title="املاک اخیر" description="آخرین ملک‌های افزوده‌شده به بازار">
      {loading ? (
        <div className="@container">
          <div className="grid grid-cols-1 gap-3 @[22rem]:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <PropertySkeleton key={i} />
            ))}
          </div>
        </div>
      ) : properties.length === 0 ? (
        <EmptyState title="هنوز ملکی ثبت نشده است" description="ملک‌های جدید اینجا نمایش داده می‌شوند." />
      ) : (
        <div className="@container">
          <div className="grid grid-cols-1 gap-3 @[22rem]:grid-cols-2">
            {properties.map((property) => (
              <Link
                key={property.id}
                href={`/properties/${property.id}`}
                className="group flex min-w-0 flex-col rounded-xl border border-border/60 bg-card p-3 transition-all hover:border-primary/40 hover:shadow-sm sm:p-4"
              >
                <div className="flex min-w-0 items-start justify-between gap-2">
                  <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Building2Icon className="size-3.5 shrink-0" />
                    <span className="truncate">{property.code}</span>
                  </span>
                  <StatusBadge
                    status={property.status}
                    label={PROPERTY_STATUS_LABELS[property.status]}
                    colorClassName={PROPERTY_STATUS_COLORS[property.status]}
                    className="shrink-0"
                  />
                </div>
                <p className="mt-2 line-clamp-2 min-w-0 text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                  {property.title}
                </p>
                <div className="mt-auto flex min-w-0 flex-wrap items-center justify-between gap-x-2 gap-y-1 pt-3">
                  <span className="truncate font-heading text-sm font-semibold text-foreground">
                    {formatCompact(property.price)}
                  </span>
                  <span className="inline-flex min-w-0 max-w-full items-center gap-1 text-xs text-muted-foreground">
                    <MapPinIcon className="size-3 shrink-0" />
                    <span className="truncate">{property.city}</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  );
}
