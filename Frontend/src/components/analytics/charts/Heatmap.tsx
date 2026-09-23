"use client";

import * as React from "react";
import { createPortal } from "react-dom";

import { AnalyticsCard } from "@/components/analytics";
import { formatNumber, formatPercent } from "@/components/analytics/lib/chart-format";
import { TOKEN_HEX } from "@/components/analytics/lib/chart-colors";
import type { ChartColor, HeatmapCell } from "@/components/analytics/types/analytics";
import { ACTIVITY_TYPE_LABELS } from "@/constants";
import { cn } from "@/lib/utils";
import { ActivityType } from "@/types";

export interface HeatmapProps {
  title: string;
  subtitle?: string;
  data: HeatmapCell[];
  className?: string;
}

const DAYS = [
  { key: "Sat", label: "شنبه" },
  { key: "Sun", label: "یکشنبه" },
  { key: "Mon", label: "دوشنبه" },
  { key: "Tue", label: "سه‌شنبه" },
  { key: "Wed", label: "چهارشنبه" },
  { key: "Thu", label: "پنجشنبه" },
  { key: "Fri", label: "جمعه" },
] as const;

const HOURS = Array.from({ length: 13 }, (_, i) => i + 8); // 8..20
const DAY_COL = "72px";

const TYPE_COLOR: Record<string, ChartColor> = {
  [ActivityType.CALL]: "blue",
  [ActivityType.MEETING]: "violet",
  [ActivityType.VISIT]: "emerald",
  [ActivityType.REMINDER]: "amber",
  [ActivityType.NOTE]: "slate",
  [ActivityType.EMAIL]: "indigo",
  [ActivityType.WHATSAPP]: "cyan",
};

function faHour(hour: number): string {
  return hour.toLocaleString("fa-IR");
}

function hourRangeLabel(hour: number): string {
  return `${faHour(hour)}:۰۰ تا ${faHour(hour + 1)}:۰۰`;
}

type HoverState = {
  day: string;
  hour: number;
  x: number;
  y: number;
};

export function Heatmap({ title, subtitle, data, className }: HeatmapProps) {
  const [hover, setHover] = React.useState<HoverState | null>(null);

  const maxValue = React.useMemo(
    () => Math.max(1, ...data.map((c) => c.value)),
    [data],
  );

  const lookup = React.useMemo(() => {
    const map = new Map<string, HeatmapCell>();
    for (const cell of data) map.set(`${cell.day}-${cell.hour}`, cell);
    return map;
  }, [data]);

  const totals = React.useMemo(() => {
    const byDay = new Map<string, number>();
    let all = 0;
    let filled = 0;
    for (const cell of data) {
      all += cell.value;
      if (cell.value > 0) filled += 1;
      byDay.set(cell.day, (byDay.get(cell.day) ?? 0) + cell.value);
    }
    const avg = filled > 0 ? all / filled : 0;
    return { byDay, all, avg };
  }, [data]);

  const moveTip = React.useCallback((day: string, hour: number, e: React.MouseEvent) => {
    setHover({ day, hour, x: e.clientX, y: e.clientY });
  }, []);

  const hoverCell = hover ? lookup.get(`${hover.day}-${hover.hour}`) : undefined;
  const hoverDay = DAYS.find((d) => d.key === hover?.day);

  return (
    <AnalyticsCard title={title} subtitle={subtitle} className={className} bodyPadding="px-6 pb-6 pt-4">
      <div className="relative w-full overflow-x-auto">
        <div className="min-w-[560px]">
          <div
            className="grid gap-1 text-[10px] text-muted-foreground"
            style={{ gridTemplateColumns: `${DAY_COL} repeat(${HOURS.length}, minmax(0, 1fr))` }}
          >
            <div />
            {HOURS.map((h) => (
              <div key={h} className="text-center tabular-nums">
                {faHour(h)}
              </div>
            ))}
          </div>

          <div className="mt-1 space-y-1">
            {DAYS.map((day) => (
              <div
                key={day.key}
                className="grid items-center gap-1"
                style={{ gridTemplateColumns: `${DAY_COL} repeat(${HOURS.length}, minmax(0, 1fr))` }}
              >
                <div className="text-xs font-medium text-muted-foreground">{day.label}</div>
                {HOURS.map((hour) => {
                  const cell = lookup.get(`${day.key}-${hour}`);
                  const value = cell?.value ?? 0;
                  const intensity = value / maxValue;
                  return (
                    <div
                      key={`${day.key}-${hour}`}
                      className="aspect-square cursor-default rounded-[4px] transition-transform hover:scale-110"
                      style={{
                        backgroundColor: "var(--chart-blue)",
                        opacity: value === 0 ? 0.08 : 0.15 + intensity * 0.85,
                      }}
                      onMouseEnter={(e) => moveTip(day.key, hour, e)}
                      onMouseMove={(e) => moveTip(day.key, hour, e)}
                      onMouseLeave={() => setHover(null)}
                    />
                  );
                })}
              </div>
            ))}
          </div>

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

        {hover && hoverDay
          ? createPortal(
              <HeatmapTooltip
                dayLabel={hoverDay.label}
                hour={hover.hour}
                cell={hoverCell}
                dayTotal={totals.byDay.get(hover.day) ?? 0}
                allTotal={totals.all}
                avgFilled={totals.avg}
                isPeak={(hoverCell?.value ?? 0) > 0 && (hoverCell?.value ?? 0) === maxValue}
                x={hover.x}
                y={hover.y}
              />,
              document.body,
            )
          : null}
      </div>
    </AnalyticsCard>
  );
}

function HeatmapTooltip({
  dayLabel,
  hour,
  cell,
  dayTotal,
  allTotal,
  avgFilled,
  isPeak,
  x,
  y,
}: {
  dayLabel: string;
  hour: number;
  cell?: HeatmapCell;
  dayTotal: number;
  allTotal: number;
  avgFilled: number;
  isPeak: boolean;
  x: number;
  y: number;
}) {
  const tipRef = React.useRef<HTMLDivElement>(null);
  const [pos, setPos] = React.useState({ left: x, top: y, ready: false });

  const value = cell?.value ?? 0;
  const types = Object.entries(cell?.byType ?? {})
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1]);

  const dayShare = dayTotal > 0 ? (value / dayTotal) * 100 : 0;
  const allShare = allTotal > 0 ? (value / allTotal) * 100 : 0;
  const vsAvg =
    avgFilled > 0 && value > 0 ? ((value - avgFilled) / avgFilled) * 100 : null;

  React.useLayoutEffect(() => {
    const el = tipRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const gap = 12;
    const pad = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = x - width / 2;
    let top = y - height - gap;
    if (top < pad) top = y + gap;
    if (left < pad) left = pad;
    if (left + width > vw - pad) left = Math.max(pad, vw - width - pad);
    if (top + height > vh - pad) top = Math.max(pad, vh - height - pad);

    setPos({ left, top, ready: true });
  }, [x, y, dayLabel, hour, value, isPeak]);

  return (
    <div
      ref={tipRef}
      className="pointer-events-none fixed z-[80] min-w-[200px] overflow-hidden rounded-xl border border-border/70 bg-popover/95 text-xs shadow-lg"
      dir="rtl"
      style={{
        left: pos.left,
        top: pos.top,
        opacity: pos.ready ? 1 : 0,
      }}
    >
      <div className="border-b border-border/50 bg-muted/40 px-3 py-1.5">
        <p className="font-medium text-foreground">{dayLabel}</p>
        <p className="mt-0.5 tabular-nums text-[11px] text-muted-foreground">
          {hourRangeLabel(hour)}
        </p>
      </div>

      <div className="space-y-1.5 px-3 py-2">
        <div className="flex items-center justify-between gap-3">
          <span className="text-muted-foreground">فعالیت برنامه‌ریزی‌شده</span>
          <span className="font-semibold tabular-nums text-foreground">
            {formatNumber(value)}
          </span>
        </div>

        {isPeak ? (
          <p className="text-[11px] font-medium text-[var(--chart-blue)]">شلوغ‌ترین بازهٔ هفته</p>
        ) : null}

        {types.length > 0 ? (
          <div className="space-y-1 border-t border-border/40 pt-1.5">
            {types.map(([type, count]) => (
              <div key={type} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor:
                        TOKEN_HEX[TYPE_COLOR[type] ?? "slate"],
                    }}
                  />
                  <span className="text-muted-foreground">
                    {ACTIVITY_TYPE_LABELS[type as ActivityType] ?? type}
                  </span>
                </div>
                <span className="tabular-nums font-medium text-foreground">
                  {formatNumber(count)}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {value > 0 ? (
          <div className="space-y-0.5 border-t border-border/40 pt-1.5 text-[11px]">
            <TooltipMeta label="سهم همین روز" value={formatPercent(dayShare)} />
            <TooltipMeta label="سهم کل بازه" value={formatPercent(allShare)} />
            {vsAvg != null ? (
              <TooltipMeta
                label="نسبت به میانگین ساعت‌های فعال"
                value={`${vsAvg > 0 ? "+" : ""}${vsAvg.toLocaleString("fa-IR", { maximumFractionDigits: 0 })}٪`}
                tone={vsAvg > 0 ? "up" : vsAvg < 0 ? "down" : undefined}
              />
            ) : null}
          </div>
        ) : (
          <p className="text-[11px] text-muted-foreground">در این ساعت فعالیتی ثبت نشده</p>
        )}
      </div>
    </div>
  );
}

function TooltipMeta({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "up" | "down";
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "tabular-nums font-medium",
          tone === "up" && "text-success",
          tone === "down" && "text-destructive",
          !tone && "text-foreground/80",
        )}
      >
        {value}
      </span>
    </div>
  );
}
