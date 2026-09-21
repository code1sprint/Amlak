"use client";

/**
 * Consultant (or any staff) view of their own SMS send history.
 * Shows failed sends as «ارسال نشده» with a retry action.
 */

import * as React from "react";
import { Loader2Icon, MessageSquareIcon, RefreshCwIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ApiError } from "@/services/http-client";
import * as smsService from "@/services/sms-service";
import type { SmsLog, SmsStats } from "@/services/sms-service";
import { formatJalaliDateTime } from "@/lib/jalali";

const STATUS_LABELS: Record<string, string> = {
  SENT: "ارسال‌شده",
  FAILED: "ارسال نشده",
  PENDING: "زمان‌بندی‌شده",
  CANCELLED: "لغوشده",
};

const KIND_LABELS: Record<string, string> = {
  CONFIRMATION: "تأیید",
  REMINDER: "یادآوری",
  RETRY: "تلاش مجدد",
};

const RECIPIENT_TYPE_LABELS: Record<string, string> = {
  customer: "مشتری",
  consultant: "مشاور",
  super_admin: "مدیر ارشد",
};

export function MySmsReport({ compact }: { compact?: boolean }) {
  const [logs, setLogs] = React.useState<SmsLog[]>([]);
  const [stats, setStats] = React.useState<SmsStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const [st, l] = await Promise.all([
        smsService.getSmsStats(),
        smsService.listSmsLogs({
          page: 1,
          limit: compact ? 10 : 40,
          onlyMine: true,
        }),
      ]);
      setStats(st);
      setLogs(l.data);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "بارگذاری گزارش پیامک ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  }, [compact]);

  React.useEffect(() => {
    void load();
  }, [load]);

  const onRetry = async (id: string) => {
    setRetryingId(id);
    try {
      await smsService.retrySmsLog(id);
      toast.success("تلاش مجدد انجام شد");
      void load();
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "تلاش مجدد ناموفق بود",
      );
    } finally {
      setRetryingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        در حال بارگذاری گزارش پیامک…
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquareIcon className="size-4 text-primary" />
          <h3 className="text-sm font-semibold">پیامک‌های من</h3>
        </div>
        <Button size="sm" variant="ghost" onClick={() => void load()}>
          <RefreshCwIcon className="size-4" />
        </Button>
      </div>
      {stats ? (
        <p className="text-xs text-muted-foreground">
          کل {stats.total.toLocaleString("fa-IR")} · موفق{" "}
          {stats.sent.toLocaleString("fa-IR")} · ارسال نشده{" "}
          {stats.failed.toLocaleString("fa-IR")} · در انتظار{" "}
          {stats.pending.toLocaleString("fa-IR")}
        </p>
      ) : null}
      <ul className="space-y-2">
        {logs.length === 0 ? (
          <li className="text-sm text-muted-foreground">
            هنوز پیامکی ارسال نکرده‌اید.
          </li>
        ) : (
          logs.map((log) => (
            <li
              key={log.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">
                  {log.recipientName}{" "}
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {log.mobile}
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {RECIPIENT_TYPE_LABELS[log.recipientType ?? ""]
                    ? `${RECIPIENT_TYPE_LABELS[log.recipientType!]} · `
                    : ""}
                  {KIND_LABELS[log.kind] ?? log.kind} ·{" "}
                  {formatJalaliDateTime(log.createdAt)}
                </p>
                {log.status === "FAILED" && log.error ? (
                  <p className="mt-0.5 max-w-[280px] truncate text-xs text-destructive">
                    {log.error}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={log.status === "FAILED" ? "destructive" : "secondary"}
                >
                  {STATUS_LABELS[log.status] ?? log.status}
                </Badge>
                {log.status === "FAILED" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={retryingId === log.id}
                    onClick={() => void onRetry(log.id)}
                  >
                    {retryingId === log.id ? (
                      <Loader2Icon className="size-3.5 animate-spin" />
                    ) : (
                      "تلاش مجدد"
                    )}
                  </Button>
                ) : null}
              </div>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
