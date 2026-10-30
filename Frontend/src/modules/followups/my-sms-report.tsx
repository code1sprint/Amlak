"use client";

/**
 * Consultant view of their own SMS send history on /follow-ups.
 * Collapsible summary + inner status tabs (pending / failed / sent).
 * Failed sends stay highlighted with a retry action.
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronDownIcon,
  Loader2Icon,
  MessageSquareIcon,
  RefreshCwIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatJalaliDateTime } from "@/lib/jalali";
import { ApiError } from "@/services/http-client";
import * as smsService from "@/services/sms-service";
import type { SmsLog, SmsStats } from "@/services/sms-service";
import { useUserStore } from "@/store/user-store";
import { UserRole } from "@/types";

const STORAGE_KEY = "amlak.followups.smsOpen";

const INNER_TABS = ["PENDING", "FAILED", "SENT"] as const;
type InnerTab = (typeof INNER_TABS)[number];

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

const TAB_META: Record<
  InnerTab,
  { label: string; empty: string; statKey: keyof Pick<SmsStats, "pending" | "failed" | "sent"> }
> = {
  PENDING: {
    label: "در انتظار",
    empty: "یادآوری زمان‌بندی‌شده‌ای در صف نیست.",
    statKey: "pending",
  },
  FAILED: {
    label: "ارسال نشده",
    empty: "پیامک ارسال‌نشده‌ای ندارید.",
    statKey: "failed",
  },
  SENT: {
    label: "ارسال‌شده",
    empty: "پیامک ارسال‌شده‌ای نیست.",
    statKey: "sent",
  },
};

const openListeners = new Set<() => void>();

function subscribePersistedOpen(cb: () => void) {
  openListeners.add(cb);
  return () => {
    openListeners.delete(cb);
  };
}

function readPersistedOpen() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function writePersistedOpen(next: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
  } catch {
    /* ignore quota / private mode */
  }
  for (const cb of openListeners) cb();
}

function defaultInnerTab(stats: SmsStats): InnerTab {
  if (stats.failed > 0) return "FAILED";
  if (stats.pending > 0) return "PENDING";
  return "SENT";
}

function isInnerTab(value: string): value is InnerTab {
  return (INNER_TABS as readonly string[]).includes(value);
}

function toastSmsError(err: unknown, fallback: string) {
  toast.error(err instanceof ApiError ? err.message : fallback);
}

export function MySmsReport({ compact }: { compact?: boolean }) {
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;
  const onlyMine = !isSuperAdmin;

  const persistedOpen = React.useSyncExternalStore(
    subscribePersistedOpen,
    readPersistedOpen,
    () => false,
  );
  const [sessionOpen, setSessionOpen] = React.useState<boolean | null>(null);
  const open = sessionOpen ?? persistedOpen;

  const [logs, setLogs] = React.useState<SmsLog[]>([]);
  const [listTotal, setListTotal] = React.useState(0);
  const [stats, setStats] = React.useState<SmsStats | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [listLoading, setListLoading] = React.useState(false);
  const [retryingId, setRetryingId] = React.useState<string | null>(null);
  const [tab, setTab] = React.useState<InnerTab | null>(null);
  const tabTouchedRef = React.useRef(false);
  const prevFailedRef = React.useRef<number | null>(null);

  const failedCount = stats?.failed ?? 0;
  const listLimit = compact ? 10 : 40;

  const applyStats = React.useCallback((st: SmsStats) => {
    setStats(st);
    const prevFailed = prevFailedRef.current;
    if (st.failed > 0 && (prevFailed === null || prevFailed === 0)) {
      setSessionOpen(true);
      setListLoading(true);
    }
    prevFailedRef.current = st.failed;
    if (!tabTouchedRef.current) {
      setTab(defaultInnerTab(st));
    }
  }, []);

  const fetchLogs = React.useCallback(
    async (status: InnerTab) => {
      const l = await smsService.listSmsLogs({
        page: 1,
        limit: listLimit,
        onlyMine,
        status,
      });
      setLogs(l.data);
      setListTotal(l.total);
    },
    [listLimit, onlyMine],
  );

  React.useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const st = await smsService.getSmsStats();
        if (cancelled) return;
        applyStats(st);
      } catch (err) {
        if (!cancelled) toastSmsError(err, "بارگذاری گزارش پیامک ناموفق بود");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [applyStats]);

  React.useEffect(() => {
    if (!open || !tab) return;
    let cancelled = false;
    void (async () => {
      try {
        const l = await smsService.listSmsLogs({
          page: 1,
          limit: listLimit,
          onlyMine,
          status: tab,
        });
        if (cancelled) return;
        setLogs(l.data);
        setListTotal(l.total);
      } catch (err) {
        if (!cancelled) {
          toastSmsError(err, "بارگذاری فهرست پیامک ناموفق بود");
        }
      } finally {
        if (!cancelled) setListLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, tab, listLimit, onlyMine]);

  function toggle() {
    const next = !open;
    setSessionOpen(next);
    writePersistedOpen(next);
    if (next) setListLoading(true);
  }

  function onTabChange(value: string | number | null) {
    if (typeof value !== "string" || !isInnerTab(value)) return;
    tabTouchedRef.current = true;
    setLogs([]);
    setListTotal(0);
    setListLoading(true);
    setTab(value);
  }

  const onRetry = async (id: string) => {
    setRetryingId(id);
    try {
      await smsService.retrySmsLog(id);
      toast.success("تلاش مجدد انجام شد");
      const st = await smsService.getSmsStats();
      applyStats(st);
      if (tab) await fetchLogs(tab);
    } catch (err) {
      toastSmsError(err, "تلاش مجدد ناموفق بود");
    } finally {
      setRetryingId(null);
    }
  };

  const refresh = async () => {
    setLoading(true);
    if (open && tab) setListLoading(true);
    try {
      const st = await smsService.getSmsStats();
      applyStats(st);
      if (open && tab) await fetchLogs(tab);
    } catch (err) {
      toastSmsError(err, "بارگذاری گزارش پیامک ناموفق بود");
    } finally {
      setLoading(false);
      setListLoading(false);
    }
  };

  return (
    <section
      className="rounded-xl bg-card ring-1 ring-foreground/10"
      aria-labelledby="my-sms-title"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <MessageSquareIcon className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2">
              <h2
                id="my-sms-title"
                className="text-sm font-medium leading-none"
              >
                {isSuperAdmin ? "گزارش پیامک‌ها" : "پیامک‌های من"}
              </h2>
              {failedCount > 0 ? (
                <Badge variant="destructive" className="tabular-nums">
                  {failedCount.toLocaleString("fa-IR")} ارسال نشده
                </Badge>
              ) : null}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <SummaryChip
                label="کل"
                value={stats?.total}
                loading={loading && !stats}
                tone="neutral"
              />
              <SummaryChip
                label="موفق"
                value={stats?.sent}
                loading={loading && !stats}
                tone="success"
              />
              <SummaryChip
                label="ارسال نشده"
                value={stats?.failed}
                loading={loading && !stats}
                tone="destructive"
              />
              <SummaryChip
                label="در انتظار"
                value={stats?.pending}
                loading={loading && !stats}
                tone="warning"
              />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => void refresh()}
            disabled={loading || listLoading}
            aria-label="بروزرسانی پیامک‌ها"
          >
            {loading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <RefreshCwIcon className="size-4" />
            )}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={toggle}
            aria-expanded={open}
            aria-controls="my-sms-panel"
            className="gap-1"
          >
            {open ? "بستن" : "مشاهده"}
            <ChevronDownIcon
              className={cn("size-4 transition-transform", open && "rotate-180")}
            />
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {open ? (
          <motion.div
            id="my-sms-panel"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/60 px-4 py-3">
              {tab ? (
                <Tabs
                  value={tab}
                  onValueChange={onTabChange}
                  className="w-full gap-3"
                >
                  <TabsList className="h-auto w-full flex-wrap justify-start">
                    {INNER_TABS.map((key) => {
                      const count = stats?.[TAB_META[key].statKey] ?? 0;
                      const alert = key === "FAILED" && count > 0;
                      return (
                        <TabsTrigger
                          key={key}
                          value={key}
                          className={cn(
                            "gap-1.5 px-2.5",
                            alert && "text-destructive data-active:text-destructive",
                          )}
                        >
                          {TAB_META[key].label}
                          <span
                            className={cn(
                              "rounded-md px-1.5 py-px text-[10px] font-semibold tabular-nums",
                              alert
                                ? "bg-destructive/10 text-destructive"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {count.toLocaleString("fa-IR")}
                          </span>
                        </TabsTrigger>
                      );
                    })}
                  </TabsList>
                  {INNER_TABS.map((key) => (
                    <TabsContent
                      key={key}
                      value={key}
                      className="max-h-[min(36dvh,18rem)] overflow-y-auto"
                    >
                      <SmsLogList
                        logs={logs}
                        total={listTotal}
                        compact={compact}
                        loading={listLoading}
                        isSuperAdmin={isSuperAdmin}
                        empty={
                          stats && stats.total === 0
                            ? isSuperAdmin
                              ? "هنوز پیامکی در سامانه ثبت نشده است."
                              : "هنوز پیامکی ارسال نکرده‌اید."
                            : TAB_META[key].empty
                        }
                        retryingId={retryingId}
                        onRetry={onRetry}
                      />
                    </TabsContent>
                  ))}
                </Tabs>
              ) : (
                <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
                  <Loader2Icon className="size-4 animate-spin" />
                  در حال بارگذاری گزارش پیامک…
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

function SummaryChip({
  label,
  value,
  loading,
  tone,
}: {
  label: string;
  value: number | undefined;
  loading?: boolean;
  tone: "neutral" | "success" | "destructive" | "warning";
}) {
  const n = value ?? 0;
  const emphasize = n > 0;
  const toneClass =
    tone === "success"
      ? "badge-success"
      : tone === "warning"
        ? "badge-warning"
        : tone === "destructive" && emphasize
          ? "badge-destructive"
          : "badge-neutral";

  return (
    <Badge
      variant="secondary"
      className={cn("text-[11px] tabular-nums", toneClass)}
    >
      {label} {loading ? "…" : n.toLocaleString("fa-IR")}
    </Badge>
  );
}

function SmsLogList({
  logs,
  total,
  compact,
  loading,
  empty,
  isSuperAdmin,
  retryingId,
  onRetry,
}: {
  logs: SmsLog[];
  total: number;
  compact?: boolean;
  loading: boolean;
  empty: string;
  isSuperAdmin?: boolean;
  retryingId: string | null;
  onRetry: (id: string) => void;
}) {
  if (loading) {
    return (
      <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground">
        <Loader2Icon className="size-4 animate-spin" />
        در حال بارگذاری فهرست…
      </div>
    );
  }

  if (logs.length === 0) {
    return <p className="py-3 text-sm text-muted-foreground">{empty}</p>;
  }

  const hidden = compact && total > logs.length ? total - logs.length : 0;

  return (
    <ul className="space-y-2">
      {logs.map((log) => (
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
              {isSuperAdmin && log.sentByName ? ` · ثبت: ${log.sentByName}` : ""}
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
      ))}
      {hidden > 0 ? (
        <li className="text-xs text-muted-foreground">
          و {hidden.toLocaleString("fa-IR")} مورد دیگر در این وضعیت
        </li>
      ) : null}
    </ul>
  );
}
