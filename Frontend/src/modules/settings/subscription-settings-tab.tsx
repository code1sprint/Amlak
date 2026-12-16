"use client";

import * as React from "react";
import {
  CheckCircle2Icon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useLicenseStore } from "@/store/license-store";
import {
  FEATURE_CATALOG,
  PLAN_LABELS_FA,
  STATUS_LABELS_FA,
} from "@/lib/license-helpers";
import { formatDate } from "@/utils/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

function UsageBar({
  label,
  used,
  limit,
  extraCredit = 0,
  unit,
  bypassLabel,
}: {
  label: string;
  used: number;
  limit: number;
  extraCredit?: number;
  unit: string;
  bypassLabel?: string;
}) {
  const isUnlimited = limit < 0;
  const total = isUnlimited ? -1 : Math.max(0, limit) + Math.max(0, extraCredit);
  const pct =
    isUnlimited || total <= 0
      ? 0
      : Math.min(100, Math.round((used / total) * 100));
  const barColor =
    pct >= 100
      ? "bg-destructive"
      : pct >= 80
        ? "bg-amber-500"
        : "bg-primary";

  return (
    <div className="rounded-xl border border-border bg-background/50 p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-foreground">{label}</span>
        {bypassLabel ? (
          <Badge variant="secondary">{bypassLabel}</Badge>
        ) : (
          <span className="tabular-nums text-muted-foreground">
            {used.toLocaleString("fa-IR")} از{" "}
            {isUnlimited ? "نامحدود" : total.toLocaleString("fa-IR")} {unit}
          </span>
        )}
      </div>
      {!isUnlimited && !bypassLabel ? (
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full transition-all ${barColor}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      ) : null}
      {extraCredit > 0 && !bypassLabel ? (
        <p className="mt-1.5 text-xs text-muted-foreground">
          شامل {extraCredit.toLocaleString("fa-IR")} {unit} بسته شارژ مازاد
        </p>
      ) : null}
    </div>
  );
}

export function SubscriptionSettingsTab() {
  const status = useLicenseStore((s) => s.status);
  const loading = useLicenseStore((s) => s.loading);
  const fetchStatus = useLicenseStore((s) => s.fetchStatus);
  const refreshStatus = useLicenseStore((s) => s.refreshStatus);

  React.useEffect(() => {
    if (!status) {
      void fetchStatus();
    }
  }, [status, fetchStatus]);

  async function handleRefresh() {
    try {
      await refreshStatus();
      toast.success("وضعیت لایسنس از کاراپرداز بروزرسانی شد");
    } catch {
      toast.error("خطا در ارتباط با سرور لایسنس کاراپرداز");
    }
  }

  if (!status) {
    return (
      <div className="py-10 text-center text-sm text-muted-foreground">
        در حال بارگذاری اطلاعات اشتراک...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <SparklesIcon className="h-5 w-5 text-primary" />
            <h3 className="font-heading text-lg font-bold">
              پلن {PLAN_LABELS_FA[status.plan] ?? status.plan}
            </h3>
            <Badge
              variant={
                status.status === "active" || status.status === "trialing"
                  ? "default"
                  : "destructive"
              }
            >
              {STATUS_LABELS_FA[status.status] ?? status.status}
            </Badge>
            {!status.configured ? (
              <Badge variant="outline">حالت توسعه محلی (بدون قفل)</Badge>
            ) : null}
          </div>
          {status.periodEnd ? (
            <p className="text-xs text-muted-foreground">
              دوره جاری: {status.periodStart ? formatDate(status.periodStart) : "—"} تا{" "}
              {formatDate(status.periodEnd)}
              {status.lastSyncedAt
                ? ` • آخرین همگام‌سازی: ${formatDate(status.lastSyncedAt)}`
                : ""}
            </p>
          ) : null}
          {status.lastError ? (
            <p className="text-xs text-destructive">آخرین خطا: {status.lastError}</p>
          ) : null}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCwIcon className={`me-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          بروزرسانی لایسنس
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <UsageBar
          label="کاربران فعال"
          used={status.usage.activeUsers}
          limit={status.limits.maxUsers ?? -1}
          unit="کاربر"
        />
        <UsageBar
          label="سهمیه پیامک دوره"
          used={status.usage.smsSegmentsUsed}
          limit={status.limits.smsSegments ?? 0}
          extraCredit={status.creditsRemaining.smsSegments ?? 0}
          unit="بخش"
          bypassLabel={
            status.enterpriseCustomSmsActive ? "پنل اختصاصی فعال" : undefined
          }
        />
        <UsageBar
          label="سهمیه چت‌بات هوش مصنوعی"
          used={status.usage.chatbotMessagesUsed}
          limit={status.limits.chatbotMessages ?? 0}
          extraCredit={status.creditsRemaining.chatbotMessages ?? 0}
          unit="پیام"
        />
      </div>

      <div className="rounded-2xl border border-border bg-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheckIcon className="h-5 w-5 text-primary" />
          <h4 className="font-heading text-base font-semibold">
            امکانات پلن (ماتریس کاراپرداز)
          </h4>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURE_CATALOG.map((item) => {
            const enabled =
              !status.configured ||
              (status.status !== "suspended" && status.features.includes(item.key));
            return (
              <div
                key={item.key}
                className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                  enabled
                    ? "border-border bg-background/60 text-foreground"
                    : "border-border/50 bg-muted/30 text-muted-foreground"
                }`}
              >
                <div className="flex items-center gap-2">
                  {enabled ? (
                    <CheckCircle2Icon className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <LockIcon className="h-4 w-4 shrink-0 text-muted-foreground/60" />
                  )}
                  <span>{item.label}</span>
                </div>
                <span className="text-[11px] uppercase text-muted-foreground">
                  {item.tier}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
