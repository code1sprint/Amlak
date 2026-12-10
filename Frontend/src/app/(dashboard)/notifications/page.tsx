"use client";

/**
 * AMLAK CRM — Staff notification inbox
 * Persistent inbox (source of truth). The nav bell stays a short peek.
 */

import * as React from "react";
import Link from "next/link";
import { CheckCheckIcon, ChevronLeftIcon, InboxIcon, SettingsIcon } from "lucide-react";
import { toast } from "sonner";

import {
  DataTablePagination,
  EmptyState,
  ListSkeleton,
  PageHeader,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import * as notify from "@/services/notification-service";
import type { StaffNotification } from "@/services/notification-service";
import { formatDateTime, formatRelativeTime } from "@/utils/format";

const DEFAULT_PAGE_SIZE = 30;
const PAGE_SIZE_OPTIONS = [20, 30, 50];

type Filter = "all" | "unread";

function typeLabel(type: string) {
  return notify.NOTIFICATION_TYPE_LABELS[type] ?? type;
}

export default function NotificationsInboxPage() {
  const [filter, setFilter] = React.useState<Filter>("all");
  const [page, setPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = React.useState(true);
  const [markingAll, setMarkingAll] = React.useState(false);
  const [items, setItems] = React.useState<StaffNotification[]>([]);
  const [unread, setUnread] = React.useState(0);
  const [pagination, setPagination] = React.useState({
    page: 1,
    limit: DEFAULT_PAGE_SIZE,
    total: 0,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  });

  const load = React.useCallback(async (opts?: { silent?: boolean }) => {
    if (!opts?.silent) setLoading(true);
    try {
      const [list, count] = await Promise.all([
        notify.listNotifications(page, pageSize, { unread: filter === "unread" }),
        notify.getUnreadCount(),
      ]);
      setItems(list.data ?? []);
      setPagination(list.pagination);
      setUnread(count.count);
      if (
        list.pagination.totalPages > 0 &&
        page > list.pagination.totalPages
      ) {
        setPage(list.pagination.totalPages);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "بارگذاری اعلان‌ها ناموفق بود");
      setItems([]);
    } finally {
      if (!opts?.silent) setLoading(false);
    }
  }, [filter, page, pageSize]);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function markRead(n: StaffNotification) {
    if (n.readAt) return;
    try {
      await notify.markNotificationRead(n.id);
      setUnread((c) => Math.max(0, c - 1));
      if (filter === "unread") {
        setItems((prev) => prev.filter((it) => it.id !== n.id));
      } else {
        setItems((prev) =>
          prev.map((it) =>
            it.id === n.id ? { ...it, readAt: new Date().toISOString() } : it,
          ),
        );
      }
      void load({ silent: true });
    } catch {
      /* still allow navigation */
    }
  }

  async function onMarkAll() {
    setMarkingAll(true);
    try {
      await notify.markAllNotificationsRead();
      setUnread(0);
      if (filter === "unread") {
        setItems([]);
        setPage(1);
      } else {
        const now = new Date().toISOString();
        setItems((prev) =>
          prev.map((it) => ({ ...it, readAt: it.readAt ?? now })),
        );
      }
      toast.success("همه اعلان‌ها خوانده شد");
      void load({ silent: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "علامت‌گذاری ناموفق بود");
    } finally {
      setMarkingAll(false);
    }
  }

  const empty =
    filter === "unread"
      ? {
          title: "اعلان خوانده‌نشده‌ای نیست",
          description: "همه اعلان‌های صندوق خوانده شده‌اند.",
        }
      : {
          title: "صندوق اعلان خالی است",
          description: "وقتی ارجاع، پیگیری یا اعلان مدیر برای شما برسد، اینجا دیده می‌شود.",
        };

  return (
    <div className="space-y-6">
      <PageHeader
        title="صندوق اعلان"
        description="اعلان‌های همکاران شما. تنظیمات کانال و ساعات سکوت در تنظیمات می‌ماند."
        breadcrumbs={[
          { label: "داشبورد", href: "/dashboard" },
          { label: "صندوق اعلان" },
        ]}
        actions={
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={unread === 0 || markingAll}
              onClick={() => void onMarkAll()}
            >
              <CheckCheckIcon className="size-4" />
              همه خوانده
            </Button>
            <Button
              nativeButton={false}
              render={<Link href="/settings?tab=notifications" />}
              variant="outline"
              size="sm"
            >
              <SettingsIcon className="size-4" />
              تنظیمات اعلان‌ها
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant={filter === "all" ? "default" : "outline"}
          onClick={() => {
            setFilter("all");
            setPage(1);
          }}
        >
          همه
        </Button>
        <Button
          type="button"
          size="sm"
          variant={filter === "unread" ? "default" : "outline"}
          onClick={() => {
            setFilter("unread");
            setPage(1);
          }}
        >
          خوانده‌نشده
          {unread > 0 ? (
            <span className="rounded-full bg-black/10 px-1.5 text-xs">
              {toPersianDigits(unread > 99 ? 99 : unread)}
              {unread > 99 ? "+" : ""}
            </span>
          ) : null}
        </Button>
      </div>

      {loading && items.length === 0 ? (
        <ListSkeleton items={6} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={InboxIcon}
          title={empty.title}
          description={empty.description}
        />
      ) : (
        <div className="overflow-hidden rounded-lg border bg-card">
          <ul className="divide-y">
            {items.map((n) => {
              const unreadRow = !n.readAt;
              const hrefLabel =
                n.type === "manager.kpi_brief"
                  ? "مشاهده گزارش‌ها"
                  : n.href
                    ? "باز کردن"
                    : null;
              const rowClass = cn(
                "flex w-full flex-col gap-2.5 p-4 text-start transition-colors sm:flex-row sm:items-start sm:gap-3",
                unreadRow && "bg-accent/40",
              );

              return (
                <li key={n.id} className={rowClass}>
                  <button
                    type="button"
                    className="min-w-0 flex-1 space-y-1 text-start hover:opacity-90"
                    onClick={() => void markRead(n)}
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="font-medium leading-5">{n.title}</span>
                      <Badge variant="secondary">{typeLabel(n.type)}</Badge>
                    </span>
                    {n.body?.trim() ? (
                      <span className="block text-sm text-foreground/80 leading-6 whitespace-normal break-words">
                        {n.body}
                      </span>
                    ) : null}
                    <span
                      className="block text-xs text-muted-foreground/80"
                      title={formatDateTime(n.createdAt)}
                    >
                      {formatRelativeTime(n.createdAt)}
                      <span className="mx-1.5 text-border">·</span>
                      {formatDateTime(n.createdAt)}
                    </span>
                  </button>
                  <span className="flex shrink-0 items-center justify-between gap-2 border-t border-border/50 pt-2 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0.5">
                    {unreadRow ? (
                      <span className="size-2 rounded-full bg-primary" aria-label="خوانده‌نشده" />
                    ) : (
                      <span className="size-2" aria-hidden />
                    )}
                    {n.href && hrefLabel ? (
                      <Link
                        href={n.href}
                        className="inline-flex min-h-9 items-center gap-0.5 rounded-md px-2 text-xs font-medium text-primary hover:underline sm:min-h-0 sm:px-0"
                        onClick={() => void markRead(n)}
                      >
                        {hrefLabel}
                        <ChevronLeftIcon className="size-3.5" />
                      </Link>
                    ) : null}
                  </span>
                </li>
              );
            })}
          </ul>
          {pagination.total > 0 && (pagination.totalPages > 1 || pagination.total > pageSize) ? (
            <DataTablePagination
              pageIndex={Math.max(0, pagination.page - 1)}
              pageSize={pageSize}
              total={pagination.total}
              pageCount={Math.max(pagination.totalPages, 1)}
              onPageChange={(index) => setPage(index + 1)}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              pageSizeOptions={PAGE_SIZE_OPTIONS}
            />
          ) : null}
        </div>
      )}
    </div>
  );
}
