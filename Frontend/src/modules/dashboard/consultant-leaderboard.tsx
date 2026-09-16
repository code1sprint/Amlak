"use client";

/**
 * ConsultantLeaderboard — Ranking table of consultants by performance.
 * Columns: rank, name, registered properties, closed deals, conversion rate.
 * Top 3 are highlighted with medal colors and each row carries a trend arrow.
 */

import * as React from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MinusIcon,
  TrendingDownIcon,
  TrendingUpIcon,
} from "lucide-react";

import { SectionCard, EmptyState, ListSkeleton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { formatPercent, getInitials } from "@/utils/format";
import { cn } from "@/lib/utils";
import type { ConsultantRanking } from "@/hooks/use-dashboard-data";

export interface ConsultantLeaderboardProps {
  ranking: ConsultantRanking[];
  loading: boolean;
}

const MEDAL_STYLES: Record<number, { ring: string; badge: string; label: string }> = {
  1: {
    ring: "ring-warning/60 badge-warning",
    badge: "bg-warning/20 text-warning",
    label: "🥇",
  },
  2: {
    ring: "ring-muted-foreground/40 badge-neutral",
    badge: "bg-muted text-muted-foreground",
    label: "🥈",
  },
  3: {
    ring: "ring-[var(--brand-secondary)]/50 bg-[color-mix(in_oklab,var(--brand-secondary)_14%,transparent)] text-[var(--brand-secondary)]",
    badge: "bg-[color-mix(in_oklab,var(--brand-secondary)_20%,transparent)] text-[var(--brand-secondary)]",
    label: "🥉",
  },
};

function TrendPill({ trend }: { trend: ConsultantRanking["trend"] }) {
  if (trend === "flat") {
    return (
      <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
        <MinusIcon className="size-3" />
      </span>
    );
  }
  const up = trend === "up";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 text-xs font-medium",
        up ? "text-success" : "text-destructive",
      )}
    >
      {up ? <TrendingUpIcon className="size-3" /> : <TrendingDownIcon className="size-3" />}
    </span>
  );
}

export function ConsultantLeaderboard({ ranking, loading }: ConsultantLeaderboardProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);

  const scrollByDir = (direction: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.min(240, Math.max(160, el.clientWidth * 0.65));
    el.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  return (
    <SectionCard
      title="رتبه‌بندی مشاوران"
      description="عملکرد بر اساس معاملات بسته‌شده"
      contentClassName="p-0"
    >
      {loading ? (
        <div className="p-4">
          <ListSkeleton items={5} />
        </div>
      ) : ranking.length === 0 ? (
        <EmptyState title="داده‌ای موجود نیست" description="رتبه‌بندی مشاوران اینجا نمایش داده می‌شود." />
      ) : (
        <div className="relative">
          <div ref={scrollRef} className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-border/60 text-left text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">#</th>
                  <th className="px-4 py-2.5 font-medium">Consultant</th>
                  <th className="px-4 py-2.5 text-right font-medium">Listings</th>
                  <th className="px-4 py-2.5 text-right font-medium">Conv.</th>
                  <th className="px-4 py-2.5 text-right font-medium">Closed</th>
                  <th className="px-4 py-2.5 text-center font-medium">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {ranking.map((row, index) => {
                  const rank = index + 1;
                  const medal = MEDAL_STYLES[rank];
                  return (
                    <tr
                      key={row.id}
                      className={cn(
                        "transition-colors hover:bg-muted/40",
                        medal && "bg-muted/30",
                      )}
                    >
                      <td className="px-4 py-2.5">
                        <span
                          className={cn(
                            "inline-flex size-6 items-center justify-center rounded-full text-xs font-semibold",
                            medal
                              ? cn(medal.badge, "ring-1")
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {medal ? medal.label : rank}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={cn(
                              "flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1",
                              medal
                                ? medal.ring
                                : "bg-muted text-muted-foreground ring-transparent",
                            )}
                          >
                            {getInitials(row.name) || "?"}
                          </span>
                          <span className="truncate font-medium text-foreground">{row.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-foreground">
                        {row.registeredProperties}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums text-muted-foreground">
                        {formatPercent(row.conversionRate)}
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums font-semibold text-foreground">
                        {row.closedDeals}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <TrendPill trend={row.trend} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="relative min-h-11 border-t border-border/60">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => scrollByDir(-1)}
              aria-label="اسکرول به چپ"
              className="absolute bottom-2 end-2 z-10 bg-background/95 shadow-sm"
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => scrollByDir(1)}
              aria-label="اسکرول به راست"
              className="absolute bottom-2 start-2 z-10 bg-background/95 shadow-sm"
            >
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
