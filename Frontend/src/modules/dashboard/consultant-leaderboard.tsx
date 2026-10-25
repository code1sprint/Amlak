"use client";

/**
 * ConsultantLeaderboard — Manager-only ranking from KPI org breakdown.
 * Columns: activities, registered files, closed deals (participation separate).
 */

import * as React from "react";

import { SectionCard, EmptyState, ListSkeleton } from "@/components/shared";
import { getInitials } from "@/utils/format";
import { cn } from "@/lib/utils";
import type { ConsultantRanking } from "@/hooks/use-dashboard-data";

export interface ConsultantLeaderboardProps {
  ranking: ConsultantRanking[];
  loading: boolean;
  rangeLabel?: string;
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

export function ConsultantLeaderboard({ ranking, loading, rangeLabel }: ConsultantLeaderboardProps) {
  const showParticipation = ranking.some((row) => row.participationDeals > 0);
  const periodText = rangeLabel ?? "ماه جاری";

  return (
    <SectionCard
      title="رتبه‌بندی مشاوران"
      description={
        ranking.length > 0
          ? `${ranking.length.toLocaleString("fa-IR")} مشاور — فعالیت، فایل و معاملات در ${periodText}`
          : `فعالیت، فایل و معاملات در ${periodText} — از تفکیک سازمانی گزارش`
      }
      className="h-full min-h-0"
      contentClassName="flex min-h-0 flex-1 flex-col p-0 pt-0"
    >
      {loading ? (
        <div className="p-4">
          <ListSkeleton items={5} />
        </div>
      ) : ranking.length === 0 ? (
        <EmptyState
          title="داده‌ای موجود نیست"
          description="رتبه‌بندی فقط از تفکیک سازمانی گزارش KPI همین ماه ساخته می‌شود."
        />
      ) : (
        <div className="relative flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 max-h-[420px] flex-1 overflow-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="sticky top-0 z-10 border-b border-border/60 bg-card text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 text-start font-medium">#</th>
                  <th className="px-4 py-2.5 text-start font-medium">مشاور</th>
                  <th className="px-4 py-2.5 text-end font-medium">فعالیت</th>
                  <th className="px-4 py-2.5 text-end font-medium">فایل</th>
                  <th className="px-4 py-2.5 text-end font-medium">معاملات</th>
                  {showParticipation ? (
                    <th className="px-4 py-2.5 text-end font-medium">مشارکت</th>
                  ) : null}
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
                      <td className="px-4 py-2.5 text-end tabular-nums text-foreground">
                        {row.activities}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums text-foreground">
                        {row.registeredProperties}
                      </td>
                      <td className="px-4 py-2.5 text-end tabular-nums font-semibold text-foreground">
                        {row.closedDeals}
                      </td>
                      {showParticipation ? (
                        <td className="px-4 py-2.5 text-end tabular-nums text-muted-foreground">
                          {row.participationDeals}
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </SectionCard>
  );
}
