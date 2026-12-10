"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BellIcon, CheckCheckIcon, Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateTime, formatRelativeTime } from "@/utils/format";
import { toPersianDigits } from "@/lib/jalali";
import { cn } from "@/lib/utils";
import * as notify from "@/services/notification-service";
import type { StaffNotification } from "@/services/notification-service";

const POLL_MS = 30_000;

export function NotificationsMenu() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [unread, setUnread] = React.useState(0);
  const [items, setItems] = React.useState<StaffNotification[]>([]);

  const refreshCount = React.useCallback(async () => {
    try {
      const res = await notify.getUnreadCount();
      setUnread(res.count);
    } catch {
      /* session/network — ignore */
    }
  }, []);

  const refreshList = React.useCallback(async () => {
    setLoading(true);
    try {
      const [list, count] = await Promise.all([
        notify.listNotifications(1, 15),
        notify.getUnreadCount(),
      ]);
      setItems(list.data);
      setUnread(count.count);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void refreshCount();
    const id = window.setInterval(() => void refreshCount(), POLL_MS);
    return () => window.clearInterval(id);
  }, [refreshCount]);

  React.useEffect(() => {
    if (open) void refreshList();
  }, [open, refreshList]);

  async function onOpenItem(n: StaffNotification) {
    if (!n.readAt) {
      try {
        await notify.markNotificationRead(n.id);
        setUnread((c) => Math.max(0, c - 1));
        setItems((prev) =>
          prev.map((it) =>
            it.id === n.id ? { ...it, readAt: new Date().toISOString() } : it,
          ),
        );
      } catch {
        /* still navigate */
      }
    }
    setOpen(false);
    // KPI brief narrative lives in body; land on inbox so it stays readable.
    // /reports also shows today's brief banner when href is used from inbox.
    if (n.type === "manager.kpi_brief") {
      router.push("/notifications");
      return;
    }
    if (n.href) router.push(n.href);
  }

  async function onMarkAll() {
    try {
      await notify.markAllNotificationsRead();
      setUnread(0);
      setItems((prev) =>
        prev.map((it) => ({ ...it, readAt: it.readAt ?? new Date().toISOString() })),
      );
    } catch {
      /* ignore */
    }
  }

  const badge = unread > 99 ? "۹۹+" : toPersianDigits(unread);

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="اعلان‌ها"
            className="relative"
          >
            <BellIcon className="size-4" />
            {unread > 0 ? (
              <span className="absolute -top-0.5 -start-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] font-medium text-destructive-foreground">
                {badge}
              </span>
            ) : null}
          </Button>
        }
      />
      <DropdownMenuContent
        align="end"
        className="w-[min(22rem,calc(100vw-1.5rem))] p-0"
        positionerClassName="z-[70]"
      >
        <div className="flex items-center justify-between gap-2 px-3 py-2">
          <p className="text-xs font-medium text-muted-foreground">اعلان‌ها</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="md:h-7 gap-1 px-2 text-xs"
            disabled={unread === 0}
            onClick={() => void onMarkAll()}
          >
            <CheckCheckIcon className="size-3.5" />
            همه خوانده
          </Button>
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="max-h-80 overflow-y-auto">
          {loading && items.length === 0 ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <Loader2Icon className="size-4 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              اعلان جدیدی نیست
            </p>
          ) : (
            items.map((n) => (
              <DropdownMenuItem
                key={n.id}
                className={cn(
                  "items-start gap-2 rounded-none px-3 py-2.5 whitespace-normal",
                  !n.readAt && "bg-accent/50",
                )}
                onClick={() => void onOpenItem(n)}
              >
                <span className="min-w-0 flex-1 space-y-0.5 text-start">
                  <span className="block text-sm font-medium leading-5">{n.title}</span>
                  {n.body?.trim() ? (
                    <span className="block text-xs text-muted-foreground leading-5 whitespace-normal break-words line-clamp-2">
                      {n.body}
                    </span>
                  ) : null}
                  <span
                    className="block text-[11px] text-muted-foreground/80"
                    title={formatDateTime(n.createdAt)}
                  >
                    {formatRelativeTime(n.createdAt)}
                    <span className="mx-1 text-border">·</span>
                    {formatDateTime(n.createdAt)}
                  </span>
                </span>
                {!n.readAt ? (
                  <span className="mt-1 size-1.5 shrink-0 rounded-full bg-primary" />
                ) : null}
              </DropdownMenuItem>
            ))
          )}
        </div>
        <DropdownMenuSeparator className="m-0" />
        <div className="space-y-0.5 px-2 py-1.5">
          <Link
            href="/notifications"
            className="block rounded-md px-2 py-2.5 text-xs font-medium hover:bg-accent hover:text-accent-foreground md:py-1.5"
            onClick={() => setOpen(false)}
          >
            مشاهده همه
          </Link>
          <Link
            href="/settings?tab=notifications"
            className="block rounded-md px-2 py-2.5 text-xs text-muted-foreground hover:bg-accent hover:text-accent-foreground md:py-1.5"
            onClick={() => setOpen(false)}
          >
            تنظیمات اعلان‌ها
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
