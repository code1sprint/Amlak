"use client";

import * as React from "react";
import { BellIcon, Loader2Icon, SmartphoneIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  canUseWebPush,
  currentPushEnabled,
  disableBrowserPush,
  enableBrowserPush,
} from "@/lib/web-push-client";
import { ApiError } from "@/services/http-client";
import * as notify from "@/services/notification-service";
import type {
  NotificationChannel,
  NotificationPreferences,
} from "@/services/notification-service";
import { NOTIFICATION_TYPE_LABELS } from "@/services/notification-service";
import { ManualNotifyForm } from "@/modules/settings/manual-notify-form";
import { useUserStore } from "@/store/user-store";
import { UserRole } from "@/types";

const CHANNELS: { value: NotificationChannel; label: string }[] = [
  { value: "in_app_push", label: "صندوق و پوش" },
  { value: "in_app", label: "فقط صندوق" },
  { value: "off", label: "خاموش" },
];

const WEEKDAYS: { value: number; label: string }[] = [
  { value: 6, label: "شنبه" },
  { value: 0, label: "یکشنبه" },
  { value: 1, label: "دوشنبه" },
  { value: 2, label: "سه‌شنبه" },
  { value: 3, label: "چهارشنبه" },
  { value: 4, label: "پنجشنبه" },
  { value: 5, label: "جمعه" },
];

export function NotificationPrefsForm() {
  const role = useUserStore((s) => s.currentUser?.role);
  const canSendManual = role === UserRole.MANAGER || role === UserRole.SUPER_ADMIN;
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [prefs, setPrefs] = React.useState<NotificationPreferences | null>(null);
  const [pushReady, setPushReady] = React.useState(false);
  const [pushOn, setPushOn] = React.useState(false);
  const [pushBusy, setPushBusy] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await notify.getNotificationPreferences();
        if (!cancelled) setPrefs(data);
      } catch (err) {
        if (!cancelled) {
          toast.error(
            err instanceof ApiError ? err.message : "بارگذاری تنظیمات اعلان ناموفق بود",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  React.useEffect(() => {
    setPushReady(canUseWebPush());
    if (!canUseWebPush()) return;
    void currentPushEnabled().then(setPushOn);
  }, []);

  async function save(
    patch: Parameters<typeof notify.updateNotificationPreferences>[0],
  ) {
    setSaving(true);
    try {
      const next = await notify.updateNotificationPreferences(patch);
      setPrefs(next);
      toast.success("تنظیمات اعلان ذخیره شد");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "ذخیره ناموفق بود");
    } finally {
      setSaving(false);
    }
  }

  async function togglePush(enabled: boolean) {
    setPushBusy(true);
    try {
      if (enabled) {
        const ok = await enableBrowserPush();
        setPushOn(ok);
        if (!ok) {
          toast.error("مرورگر اجازهٔ پوش نداد یا کلید VAPID تنظیم نشده است");
          return;
        }
        toast.success("اعلان مرورگر فعال شد");
      } else {
        await disableBrowserPush();
        setPushOn(false);
        toast.success("اعلان مرورگر خاموش شد");
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "تغییر پوش ناموفق بود");
    } finally {
      setPushBusy(false);
    }
  }

  if (loading || !prefs) {
    return (
      <div className="flex items-center justify-center py-16 text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" />
      </div>
    );
  }

  const types = Object.keys(NOTIFICATION_TYPE_LABELS);

  return (
    <div className="space-y-6">
      {canSendManual ? <ManualNotifyForm /> : null}
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-1 flex items-center gap-2">
          <SmartphoneIcon className="size-5 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">اعلان مرورگر</h3>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          وقتی تب CRM بسته است، پوش روی همین دستگاه می‌آید. بدون کلید VAPID فقط صندوق
          داخل برنامه کار می‌کند.
        </p>
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="browser-push">فعال‌سازی اعلان مرورگر</Label>
          <Switch
            id="browser-push"
            checked={pushOn}
            disabled={!pushReady || pushBusy}
            onCheckedChange={(v) => void togglePush(Boolean(v))}
          />
        </div>
        {!pushReady ? (
          <p className="mt-2 text-xs text-muted-foreground">
            این مرورگر Web Push را پشتیبانی نمی‌کند.
          </p>
        ) : null}
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-1 flex items-center gap-2">
          <BellIcon className="size-5 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">ساعات ارسال پوش</h3>
        </div>
        <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
          پیش‌فرض شنبه تا پنجشنبه ۹ تا ۱۸ به وقت تهران است. قرار نزدیک و هشدار SLA از این
          پنجره خارج نمی‌شوند.
        </p>
        <div className="mb-4 flex items-center justify-between gap-3">
          <Label htmlFor="quiet-enabled">اعمال پنجرهٔ ارسال</Label>
          <Switch
            id="quiet-enabled"
            checked={prefs.quietHours.enabled}
            disabled={saving}
            onCheckedChange={(v) =>
              void save({ quietHours: { enabled: Boolean(v) } })
            }
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="quiet-start">شروع</Label>
            <input
              id="quiet-start"
              type="time"
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              value={prefs.quietHours.start}
              disabled={saving || !prefs.quietHours.enabled}
              onChange={(e) =>
                void save({ quietHours: { start: e.target.value } })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="quiet-end">پایان</Label>
            <input
              id="quiet-end"
              type="time"
              className="h-9 w-full rounded-md border bg-background px-3 text-sm"
              value={prefs.quietHours.end}
              disabled={saving || !prefs.quietHours.enabled}
              onChange={(e) => void save({ quietHours: { end: e.target.value } })}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {WEEKDAYS.map((d) => {
            const on = prefs.quietHours.days.includes(d.value);
            return (
              <Button
                key={d.value}
                type="button"
                size="sm"
                variant={on ? "default" : "outline"}
                disabled={saving || !prefs.quietHours.enabled}
                onClick={() => {
                  const days = on
                    ? prefs.quietHours.days.filter((x) => x !== d.value)
                    : [...prefs.quietHours.days, d.value];
                  void save({ quietHours: { days } });
                }}
              >
                {d.label}
              </Button>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <h3 className="mb-4 text-base font-semibold sm:text-lg">نوع اعلان</h3>
        <div className="space-y-3">
          {types.map((type) => (
            <div
              key={type}
              className="flex flex-col gap-2 border-b border-border/60 py-3 last:border-0 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="text-sm">{NOTIFICATION_TYPE_LABELS[type]}</span>
              <select
                className="h-9 rounded-md border bg-background px-2 text-sm"
                value={prefs.types[type] ?? "in_app_push"}
                disabled={saving}
                onChange={(e) =>
                  void save({
                    types: { [type]: e.target.value as NotificationChannel },
                  })
                }
              >
                {CHANNELS.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
