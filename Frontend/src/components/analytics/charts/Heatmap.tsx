"use client";

import * as React from "react";

import { AnalyticsCard } from "@/components/analytics";
import { formatNumber } from "@/components/analytics/lib/chart-format";
import type { HeatmapCell } from "@/components/analytics/types/analytics";

export interface HeatmapProps {
  title: string;
  subtitle?: string;
  data: HeatmapCell[];
  className?: string;
}

const DAYS = ["Sat", "Sun", "Mon", "Tue", "Wed", "Thu", "Fri"];
const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8..20

export function Heatmap({ title, subtitle, data, className }: HeatmapProps) {
  const maxValue = React.useMemo(
    () => Math.max(1, ...data.map((c) => c.value)),
    [data],
  );

  const lookup = React.useMemo(() => {
    const map = new Map<string, number>();
    for (const cell of data) map.set(`${cell.day}-${cell.hour}`, cell.value);
    return map;
  }, [data]);

  return (
    <AnalyticsCard title={title} subtitle={subtitle} className={className} bodyPadding="px-6 pb-6 pt-4">
      <div className="w-full overflow-x-auto">
        <div className="min-w-[520px]">
          {/* Hour header */}
          <div
            className="grid gap-1 text-[10px] text-muted-foreground"
            style={{ gridTemplateColumns: `44px repeat(${HOURS.length}, minmax(0, 1fr))` }}
          >
            <div />
            {HOURS.map((h) => (
              <div key={h} className="text-center">
                {h}
              </div>
            ))}
          </div>

          {/* Day rows */}
          <div className="mt-1 space-y-1">
            {DAYS.map((day) => (
              <div
                key={day}
                className="grid items-center gap-1"
                style={{ gridTemplateColumns: `44px repeat(${HOURS.length}, minmax(0, 1fr))` }}
              >
                <div className="text-xs font-medium text-muted-foreground">{day}</div>
                {HOURS.map((hour) => {
                  const value = lookup.get(`${day}-${hour}`) ?? 0;
                  const intensity = value / maxValue;
                  return (
                    <div
                      key={`${day}-${hour}`}
                      title={`${day} ${hour}:00 — ${formatNumber(value)} فعالیت`}
                      className="aspect-square rounded-[4px] transition-transform hover:scale-110"
                      style={{
                        backgroundColor: "var(--chart-blue)",
                        opacity: value === 0 ? 0.08 : 0.15 + intensity * 0.85,
                      }}
                    />
                  );
                })}
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-4 flex items-center justify-end gap-2 text-[10px] text-muted-foreground">
            <span>کمتر</span>
            <div className="flex gap-0.5">
              {[0.15, 0.4, 0.6, 0.8, 1].map((o) => (
                <span
                  key={o}
                  className="size-3 rounded-[3px]"
                  style={{ backgroundColor: "var(--chart-blue)", opacity: o }}
                />
              ))}
            </div>
            <span>بیشتر</span>
          </div>
        </div>
      </div>
    </AnalyticsCard>
  );
}
