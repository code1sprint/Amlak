"use client";

/**
 * Manager-only follow-up pulse: overdue per consultant, completions this week,
 * and outcome breakdown from already-loaded activities.
 */

import * as React from "react";
import Link from "next/link";
import { TriangleAlertIcon } from "lucide-react";

import { SectionCard, EmptyState, ListSkeleton } from "@/components/shared";
import { ACTIVITY_OUTCOME_LABELS } from "@/constants";
import { ActivityOutcome, ActivityStatus } from "@/types";
import type { Activity, User } from "@/types";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import { isCompletedThisWeek, isOverdue } from "@/modules/followups/date-utils";

export interface FollowUpTeamPulseProps {
  activities: Activity[];
  users: User[];
  loading?: boolean;
}

interface ConsultantRow {
  id: string;
  name: string;
  overdue: number;
  completedWeek: number;
}

function outcomeLabel(code: string): string {
  return (
    ACTIVITY_OUTCOME_LABELS[code as ActivityOutcome] ?? code
  );
}

export function FollowUpTeamPulse({
  activities,
  users,
  loading,
}: FollowUpTeamPulseProps) {
  const now = React.useMemo(() => new Date(), []);

  const { rows, outcomes, overdueTotal, completedWeek } = React.useMemo(() => {
    const nameById = new Map<string, string>();
    for (const u of users) nameById.set(u.id, u.name);

    const overdueBy = new Map<string, number>();
    const doneBy = new Map<string, number>();
    const outcomeBy = new Map<string, number>();
    let overdueTotal = 0;
    let completedWeek = 0;

    for (const a of activities) {
      if (isOverdue(a, now)) {
        overdueTotal += 1;
        overdueBy.set(a.consultantId, (overdueBy.get(a.consultantId) ?? 0) + 1);
      }
      if (isCompletedThisWeek(a, now)) {
        completedWeek += 1;
        doneBy.set(a.consultantId, (doneBy.get(a.consultantId) ?? 0) + 1);
      }
      if (a.status === ActivityStatus.COMPLETED && a.outcome) {
        const key = String(a.outcome);
        outcomeBy.set(key, (outcomeBy.get(key) ?? 0) + 1);
      }
    }

    const ids = new Set<string>([...overdueBy.keys(), ...doneBy.keys()]);
    const rows: ConsultantRow[] = [...ids]
      .map((id) => ({
        id,
        name: nameById.get(id) || "مشاور",
        overdue: overdueBy.get(id) ?? 0,
        completedWeek: doneBy.get(id) ?? 0,
      }))
      .sort((a, b) => b.overdue - a.overdue || b.completedWeek - a.completedWeek);

    const outcomes = [...outcomeBy.entries()]
      .map(([outcome, count]) => ({ outcome, count }))
      .sort((a, b) => b.count - a.count);

    return { rows, outcomes, overdueTotal, completedWeek };
  }, [activities, users, now]);

  return (
    <SectionCard
      title="نبض پیگیری تیم"
      description="سررسید گذشته و تکمیل این هفته از حداکثر ۱۰۰۰ فعالیت اخیر — عدد KPI نیست"
      actions={
        <Link
          href="/follow-ups"
          className="text-xs font-medium text-primary hover:underline"
        >
          میزکار پیگیری‌ها
        </Link>
      }
    >
      {loading ? (
        <ListSkeleton items={4} />
      ) : rows.length === 0 && outcomes.length === 0 ? (
        <EmptyState
          title="هنوز داده‌ای نیست"
          description="با ثبت و تکمیل پیگیری‌ها، عملکرد تیم اینجا دیده می‌شود."
        />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <Link
              href="/follow-ups"
              className="inline-flex items-center gap-1.5 rounded-lg bg-destructive/10 px-2.5 py-1 text-xs font-medium text-destructive"
            >
              <TriangleAlertIcon className="size-3.5" />
              {toPersianDigits(overdueTotal)} سررسید گذشته
            </Link>
            <span className="inline-flex items-center rounded-lg bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
              {toPersianDigits(completedWeek)} تکمیل این هفته
            </span>
          </div>

          {rows.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[280px] text-sm">
                <thead>
                  <tr className="border-b border-border/70 text-xs text-muted-foreground">
                    <th className="px-2 py-1.5 text-start font-medium">مشاور</th>
                    <th className="px-2 py-1.5 text-start font-medium">سررسید گذشته</th>
                    <th className="px-2 py-1.5 text-start font-medium">تکمیل این هفته</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id} className="border-b border-border/40 last:border-0">
                      <td className="px-2 py-2 font-medium">{row.name}</td>
                      <td
                        className={cn(
                          "px-2 py-2 tabular-nums",
                          row.overdue > 0 ? "font-semibold text-destructive" : "text-muted-foreground",
                        )}
                      >
                        {toPersianDigits(row.overdue)}
                      </td>
                      <td className="px-2 py-2 tabular-nums text-muted-foreground">
                        {toPersianDigits(row.completedWeek)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {outcomes.length > 0 ? (
            <div className="space-y-1.5">
              <p className="text-xs font-medium text-muted-foreground">
                نتایج ثبت‌شده
              </p>
              <div className="flex flex-wrap gap-1.5">
                {outcomes.map((o) => (
                  <span
                    key={o.outcome}
                    className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-foreground"
                  >
                    {outcomeLabel(o.outcome)}{" "}
                    <span className="text-muted-foreground">
                      {toPersianDigits(o.count)}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      )}
    </SectionCard>
  );
}
