"use client";

/**
 * Super-admin SMS panel — settings, credit, and global send reports.
 */

import * as React from "react";
import {
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  MessageSquareIcon,
  RefreshCwIcon,
  WalletIcon,
} from "lucide-react";
import { toast } from "sonner";

import { UserRole } from "@/types";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared";
import { ApiError } from "@/services/http-client";
import * as smsService from "@/services/sms-service";
import type { SmsLog, SmsSettings, SmsStats } from "@/services/sms-service";
import { formatJalaliDateTime } from "@/lib/jalali";

const STATUS_LABELS: Record<string, string> = {
  SENT: "ارسال‌شده",
  FAILED: "ارسال نشده",
  PENDING: "زمان‌بندی‌شده",
  CANCELLED: "لغوشده",
};

const KIND_LABELS: Record<string, string> = {
  CONFIRMATION: "تأیید جلسه",
  REMINDER: "یادآوری",
  RETRY: "تلاش مجدد",
};

const RECIPIENT_TYPE_LABELS: Record<string, string> = {
  customer: "مشتری",
  consultant: "مشاور",
  super_admin: "مدیر ارشد",
};

export function SmsPanelForm() {
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;

  const [settings, setSettings] = React.useState<SmsSettings | null>(null);
  const [credit, setCredit] = React.useState<number | null>(null);
  const [stats, setStats] = React.useState<SmsStats | null>(null);
  const [logs, setLogs] = React.useState<SmsLog[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [apiKeyInput, setApiKeyInput] = React.useState("");
  const [showApiKey, setShowApiKey] = React.useState(false);
  const [clearApiKey, setClearApiKey] = React.useState(false);

  const load = React.useCallback(async () => {
    if (!isSuperAdmin) return;
    setLoading(true);
    setError(null);
    try {
      const [s, c, st, l] = await Promise.all([
        smsService.getSmsSettings(),
        smsService.getSmsCredit().catch(() => ({ credit: NaN })),
        smsService.getSmsStats(),
        smsService.listSmsLogs({ page: 1, limit: 30 }),
      ]);
      setSettings(s);
      setCredit(Number.isFinite(c.credit) ? c.credit : null);
      setStats(st);
      setLogs(l.data);
      // Bind effective key so type=password shows real dots (not an empty placeholder).
      setApiKeyInput(s.apiKey ?? "");
      setShowApiKey(false);
      setClearApiKey(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "بارگذاری پنل پیامکی ناموفق بود",
      );
    } finally {
      setLoading(false);
    }
  }, [isSuperAdmin]);

  React.useEffect(() => {
    void load();
  }, [load]);

  if (!isSuperAdmin) {
    return (
      <EmptyState
        icon={MessageSquareIcon}
        title="دسترسی محدود"
        description="فقط مدیر ارشد می‌تواند پنل پیامکی را مشاهده کند."
      />
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground">
        <Loader2Icon className="size-5 animate-spin" />
        در حال بارگذاری پنل پیامکی…
      </div>
    );
  }

  if (error || !settings) {
    return (
      <EmptyState
        icon={MessageSquareIcon}
        title="خطا در بارگذاری"
        description={error ?? "تنظیمات پیامک یافت نشد"}
        action={
          <Button variant="outline" onClick={() => void load()}>
            تلاش مجدد
          </Button>
        }
      />
    );
  }

  const save = async () => {
    setSaving(true);
    try {
      const payload: smsService.UpdateSmsSettingsInput = {
        enabled: settings.enabled,
        templateId: settings.templateId,
        staffTemplateId: settings.staffTemplateId,
        lineNumber: settings.lineNumber,
        senderName: settings.senderName,
        reminderOffsetMin: settings.reminderOffsetMin,
        allowedIp: settings.allowedIp,
      };
      const trimmedKey = apiKeyInput.trim();
      if (clearApiKey) {
        payload.clearApiKey = true;
      } else if (trimmedKey) {
        payload.apiKey = trimmedKey;
      }
      const updated = await smsService.updateSmsSettings(payload);
      setSettings(updated);
      setApiKeyInput(updated.apiKey ?? "");
      setShowApiKey(false);
      setClearApiKey(false);
      toast.success("تنظیمات پیامک ذخیره شد");
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "ذخیره ناموفق بود");
    } finally {
      setSaving(false);
    }
  };

  const onRetry = async (id: string) => {
    try {
      await smsService.retrySmsLog(id);
      toast.success("تلاش مجدد انجام شد");
      void load();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "تلاش مجدد ناموفق بود");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">پنل پیامکی</h2>
          <p className="text-sm text-muted-foreground">
            سرویس sms.ir — کلید API را از همین صفحه تنظیم کنید (در صورت خالی بودن،
            از <code className="text-xs">SMS_API_KEY</code> محیطی استفاده می‌شود).
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCwIcon className="size-4" />
          بروزرسانی
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <div className="mb-1 flex items-center gap-2 text-sm text-muted-foreground">
            <WalletIcon className="size-4" />
            اعتبار باقی‌مانده
          </div>
          <p className="text-2xl font-semibold">
            {credit === null ? "—" : credit.toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="mb-1 text-sm text-muted-foreground">کل ارسال‌ها</p>
          <p className="text-2xl font-semibold">
            {(stats?.total ?? 0).toLocaleString("fa-IR")}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            موفق {(stats?.sent ?? 0).toLocaleString("fa-IR")} · ناموفق{" "}
            {(stats?.failed ?? 0).toLocaleString("fa-IR")} · در انتظار{" "}
            {(stats?.pending ?? 0).toLocaleString("fa-IR")}
          </p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="mb-1 text-sm text-muted-foreground">نوع کلید</p>
          <p className="font-medium">{settings.keyType}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            کلید API:{" "}
            {settings.apiKeyConfigured
              ? settings.apiKeyMasked || "پیکربندی شده"
              : "تنظیم نشده"}
          </p>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
          <div>
            <p className="text-sm font-medium">فعال بودن ارسال پیامک</p>
            <p className="text-xs text-muted-foreground">
              در صورت غیرفعال بودن، جلسه ثبت می‌شود ولی پیامک ارسال نمی‌شود.
            </p>
          </div>
          <Switch
            checked={settings.enabled}
            onCheckedChange={(v) => setSettings({ ...settings, enabled: v })}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="smsApiKey">کلید API (sms.ir)</Label>
            <div className="relative">
              <Input
                id="smsApiKey"
                type={showApiKey ? "text" : "password"}
                dir="ltr"
                autoComplete="off"
                className="h-10 pl-10 text-left font-mono text-base tracking-wider"
                placeholder={
                  apiKeyInput || clearApiKey
                    ? undefined
                    : "کلید API را وارد کنید"
                }
                value={clearApiKey ? "" : apiKeyInput}
                disabled={clearApiKey}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  if (clearApiKey) setClearApiKey(false);
                }}
              />
              <button
                type="button"
                onClick={() => setShowApiKey((v) => !v)}
                disabled={clearApiKey || !apiKeyInput}
                className="absolute top-1/2 left-2.5 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                aria-label={showApiKey ? "پنهان کردن کلید" : "نمایش کلید"}
              >
                {showApiKey ? (
                  <EyeOffIcon className="size-4" />
                ) : (
                  <EyeIcon className="size-4" />
                )}
              </button>
            </div>
            <p className="text-xs text-muted-foreground">
              به‌صورت پیش‌فرض با نقاط مخفی است؛ برای مشاهده کامل روی آیکون چشم
              کلیک کنید. اگر فیلد را خالی ذخیره کنید، کلید فعلی تغییر نمی‌کند.
            </p>
            {settings.apiKeyFromPanel ? (
              <div className="flex items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-xs text-muted-foreground"
                  onClick={() => {
                    setClearApiKey((v) => {
                      const next = !v;
                      if (next) {
                        setApiKeyInput("");
                        setShowApiKey(false);
                      } else {
                        setApiKeyInput(settings.apiKey ?? "");
                      }
                      return next;
                    });
                  }}
                >
                  {clearApiKey
                    ? "لغو پاک‌سازی کلید"
                    : "پاک کردن کلید ذخیره‌شده در پنل"}
                </Button>
                {clearApiKey ? (
                  <span className="text-xs text-destructive">
                    با ذخیره، کلید پنل پاک می‌شود (fallback محیطی باقی می‌ماند).
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="templateId">شناسه قالب مشتری (Template ID)</Label>
            <Input
              id="templateId"
              type="number"
              value={settings.templateId}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  templateId: Number(e.target.value) || 0,
                })
              }
            />
            <p className="text-xs text-muted-foreground">
              پارامترها: NAME، DATE، TIME، ACTIVITY_TYPE — پیش‌فرض ۲۹۲۹۷۲
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="staffTemplateId">
              شناسه قالب کارکنان (مشاور / مدیر ارشد)
            </Label>
            <Input
              id="staffTemplateId"
              type="number"
              value={settings.staffTemplateId}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  staffTemplateId: Number(e.target.value) || 0,
                })
              }
            />
            <p className="text-xs text-muted-foreground">
              پارامترها: NAME، DATE، TIME، CUSTOMER_NAME، ACTIVITY_TYPE — پیش‌فرض ۲۳۳۷۹۹
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="reminderOffset">یادآوری قبل از جلسه (دقیقه)</Label>
            <Input
              id="reminderOffset"
              type="number"
              value={settings.reminderOffsetMin}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  reminderOffsetMin: Number(e.target.value) || 60,
                })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="senderName">نام فرستنده در متن</Label>
            <Input
              id="senderName"
              value={settings.senderName}
              onChange={(e) =>
                setSettings({ ...settings, senderName: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="allowedIp">آی‌پی مجاز (یادداشت پنل sms.ir)</Label>
            <Input
              id="allowedIp"
              value={settings.allowedIp}
              onChange={(e) =>
                setSettings({ ...settings, allowedIp: e.target.value })
              }
            />
            <p className="text-xs text-muted-foreground">
              اگر کلید محدود به آی‌پی است، این آدرس را در پنل برنامه‌نویسان sms.ir
              سفید کنید.
            </p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lineNumber">شماره خط (اختیاری)</Label>
            <Input
              id="lineNumber"
              type="number"
              value={settings.lineNumber || ""}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  lineNumber: Number(e.target.value) || 0,
                })
              }
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ذخیره…
              </>
            ) : (
              "ذخیره تنظیمات"
            )}
          </Button>
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <h3 className="mb-3 text-base font-semibold">گزارش ارسال‌ها</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b text-right text-muted-foreground">
                <th className="px-2 py-2 font-medium">زمان</th>
                <th className="px-2 py-2 font-medium">گیرنده</th>
                <th className="px-2 py-2 font-medium">نقش</th>
                <th className="px-2 py-2 font-medium">نوع</th>
                <th className="px-2 py-2 font-medium">وضعیت</th>
                <th className="px-2 py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-2 py-8 text-center text-muted-foreground">
                    هنوز پیامکی ثبت نشده است.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="border-b last:border-0">
                    <td className="px-2 py-2 whitespace-nowrap">
                      {formatJalaliDateTime(log.createdAt)}
                    </td>
                    <td className="px-2 py-2">
                      <div>{log.recipientName}</div>
                      <div className="text-xs text-muted-foreground" dir="ltr">
                        {log.mobile}
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {RECIPIENT_TYPE_LABELS[log.recipientType ?? ""] ??
                        (log.sentByName || "—")}
                    </td>
                    <td className="px-2 py-2">
                      {KIND_LABELS[log.kind] ?? log.kind}
                    </td>
                    <td className="px-2 py-2">
                      <Badge variant="secondary">
                        {STATUS_LABELS[log.status] ?? log.status}
                      </Badge>
                      {log.error ? (
                        <p className="mt-1 max-w-[200px] truncate text-xs text-destructive">
                          {log.error}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-2 py-2">
                      {log.status === "FAILED" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => void onRetry(log.id)}
                        >
                          تلاش مجدد
                        </Button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
