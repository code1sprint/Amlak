"use client";

import * as React from "react";
import {
  MapPinIcon,
  WifiOffIcon,
  ShieldAlertIcon,
  RadioIcon,
  GlobeIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  isLiveStatus,
  isMobileOrTabletDevice,
  liveLocationStatusBadge,
  liveLocationStatusLabel,
  requestBrowserGeolocation,
} from "@/lib/live-location";
import { useLiveLocationStore } from "@/store/live-location-store";
import { formatRelativeTime } from "@/utils/format";
import { ApiError } from "@/services/http-client";

function StatusChip({
  ok,
  label,
  detail,
}: {
  ok: boolean | null;
  label: string;
  detail?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 rounded-lg border px-3 py-2",
        ok === true && "border-emerald-500/30 bg-emerald-500/5",
        ok === false && "border-amber-500/30 bg-amber-500/5",
        ok === null && "border-border bg-muted/30",
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            "size-2 shrink-0 rounded-full",
            ok === true && "bg-emerald-500",
            ok === false && "bg-amber-500",
            ok === null && "bg-muted-foreground/40",
          )}
        />
        <span className="text-sm font-medium">{label}</span>
      </div>
      {detail ? (
        <p className="ps-4 text-xs text-muted-foreground">{detail}</p>
      ) : null}
    </div>
  );
}

/**
 * Settings tab: enable/disable own live location + status chips.
 * Shared store keeps Navbar toggle in sync after mutations.
 */
export function LocationSettingsForm() {
  const enabled = useLiveLocationStore((s) => s.enabled);
  const status = useLiveLocationStore((s) => s.status);
  const lastSeen = useLiveLocationStore((s) => s.lastSeen);
  const lastUpdate = useLiveLocationStore((s) => s.lastUpdate);
  const permission = useLiveLocationStore((s) => s.permission);
  const isOnline = useLiveLocationStore((s) => s.isOnline);
  const wsConnected = useLiveLocationStore((s) => s.wsConnected);
  const mutating = useLiveLocationStore((s) => s.mutating);
  const loading = useLiveLocationStore((s) => s.loading);
  const synced = useLiveLocationStore((s) => s.synced);
  const updateIntervalSec = useLiveLocationStore((s) => s.updateIntervalSec);
  const setEnabled = useLiveLocationStore((s) => s.setEnabled);
  const setPermission = useLiveLocationStore((s) => s.setPermission);
  const syncFromServer = useLiveLocationStore((s) => s.syncFromServer);

  const [isCompactDevice, setIsCompactDevice] = React.useState(false);

  React.useEffect(() => {
    setIsCompactDevice(isMobileOrTabletDevice());
    void syncFromServer();
  }, [syncFromServer]);

  const permissionOk =
    permission === "granted"
      ? true
      : permission === "denied" ||
          permission === "unsupported" ||
          permission === "insecure"
        ? false
        : null;

  const permissionDetail =
    permission === "granted"
      ? "دسترسی داده شده"
      : permission === "denied"
        ? "دسترسی رد شده است"
        : permission === "insecure"
          ? "نیاز به HTTPS"
          : permission === "unsupported"
            ? "پشتیبانی نمی‌شود"
            : "در انتظار درخواست";

  const lastUpdateLabel = React.useMemo(() => {
    if (lastUpdate) {
      return formatRelativeTime(new Date(lastUpdate).toISOString());
    }
    if (lastSeen) return formatRelativeTime(lastSeen);
    return "—";
  }, [lastUpdate, lastSeen]);

  async function handleToggle(checked: boolean) {
    if (checked && permission === "insecure") {
      toast.error(
        "موقعیت مکانی فقط روی اتصال امن (HTTPS) یا localhost در دسترس است.",
      );
      return;
    }
    if (checked && permission === "unsupported") {
      toast.error("مرورگر شما از موقعیت مکانی پشتیبانی نمی‌کند.");
      return;
    }
    try {
      if (checked) {
        const geo = await requestBrowserGeolocation();
        if (geo === "insecure") {
          setPermission("insecure");
          toast.error(
            "موقعیت مکانی فقط روی اتصال امن (HTTPS) یا localhost در دسترس است.",
          );
          return;
        }
        if (geo === "denied") {
          setPermission("denied");
          toast.error(
            "دسترسی موقعیت مکانی مرورگر فعال نیست. از تنظیمات سایت، Location را Allow کنید.",
          );
          return;
        }
        if (geo === "granted") setPermission("granted");
        await setEnabled(true);
        if (geo === "timeout" || geo === "unavailable") {
          toast.message(
            "موقعیت زنده فعال شد؛ دریافت مختصات ممکن است چند ثانیه طول بکشد.",
          );
        } else {
          toast.success("موقعیت زنده فعال شد");
        }
        return;
      }
      await setEnabled(checked);
      toast.success(
        checked ? "موقعیت زنده فعال شد" : "موقعیت زنده غیرفعال شد",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "تغییر وضعیت موقعیت ناموفق بود",
      );
    }
  }

  const showPermissionGuide =
    isCompactDevice &&
    (permission === "denied" || permission === "insecure");
  const showOfflineGuide = isCompactDevice && !isOnline;

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <MapPinIcon className="size-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="text-base font-semibold sm:text-lg">موقعیت مکانی</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              موقعیت شما فقط برای مدیر ارشد سازمان نمایش داده می‌شود و هر{" "}
              {(updateIntervalSec || 30).toLocaleString("fa-IR")} ثانیه به‌روز
              می‌شود.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="min-w-0 space-y-1">
            <Label htmlFor="live-loc-enable" className="text-sm font-medium">
              موقعیت زنده
            </Label>
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={liveLocationStatusBadge(status)}>
                {liveLocationStatusLabel(status)}
              </Badge>
              {enabled && isLiveStatus(status) ? (
                <span className="inline-flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/70 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                  </span>
                  در حال ارسال
                </span>
              ) : null}
            </div>
          </div>
          <Switch
            id="live-loc-enable"
            checked={enabled}
            disabled={mutating || loading || !synced}
            onCheckedChange={(v) => void handleToggle(Boolean(v))}
          />
        </div>

        <p className="mt-3 text-xs text-muted-foreground">
          آخرین به‌روزرسانی: {lastUpdateLabel}
        </p>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <h4 className="mb-3 text-sm font-semibold">وضعیت اتصال</h4>
        <div className="grid gap-2 sm:grid-cols-2">
          <StatusChip
            ok={permissionOk}
            label="مجوز موقعیت"
            detail={permissionDetail}
          />
          <StatusChip
            ok={isOnline}
            label="اینترنت"
            detail={isOnline ? "متصل" : "قطع شده"}
          />
          <StatusChip
            ok={wsConnected}
            label="اتصال زنده (WS)"
            detail={wsConnected ? "متصل" : "قطع"}
          />
          <StatusChip
            ok={enabled ? isLiveStatus(status) : null}
            label="موقعیت زنده"
            detail={
              !enabled
                ? "غیرفعال"
                : isLiveStatus(status)
                  ? "فعال و در حال ارسال"
                  : liveLocationStatusLabel(status)
            }
          />
        </div>
      </div>

      {showPermissionGuide ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <ShieldAlertIcon className="size-4 shrink-0" />
            راهنمای فعال‌سازی موقعیت
          </div>
          {permission === "denied" ? (
            <ol className="list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-amber-950/90 dark:text-amber-50/90">
              <li>به تنظیمات دستگاه بروید.</li>
              <li>بخش «موقعیت مکانی» یا Location را باز کنید.</li>
              <li>برای مرورگر این برنامه، دسترسی را روی «اجازه» بگذارید.</li>
              <li>صفحه را تازه‌سازی کنید و دوباره موقعیت زنده را فعال کنید.</li>
            </ol>
          ) : (
            <p className="text-sm leading-relaxed text-amber-950/90 dark:text-amber-50/90">
              مرورگر فقط در محیط امن (HTTPS) یا localhost می‌تواند موقعیت را
              بخواند. سایت را با آدرس HTTPS باز کنید.
            </p>
          )}
          <p className="mt-3 text-xs text-muted-foreground">
            مرورگرها اجازه باز کردن مستقیم تنظیمات سیستم‌عامل را نمی‌دهند؛ لطفاً
            مراحل بالا را دستی انجام دهید.
          </p>
        </div>
      ) : null}

      {showOfflineGuide ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <WifiOffIcon className="size-4 shrink-0" />
            اتصال اینترنت قطع است
          </div>
          <ol className="list-decimal space-y-1.5 ps-5 text-sm leading-relaxed text-amber-950/90 dark:text-amber-50/90">
            <li>Wi‑Fi یا دادهٔ موبایل را روشن کنید.</li>
            <li>از حالت هواپیما خارج شوید.</li>
            <li>پس از اتصال، موقعیت به‌صورت خودکار دوباره ارسال می‌شود.</li>
          </ol>
        </div>
      ) : null}

      {!isCompactDevice && (permission === "denied" || permission === "insecure") ? (
        <div className="rounded-xl border bg-muted/40 p-4 text-sm text-muted-foreground">
          <div className="mb-1 flex items-center gap-2 font-medium text-foreground">
            <GlobeIcon className="size-4" />
            راهنما
          </div>
          {permission === "denied" ? (
            <p>
              دسترسی موقعیت در مرورگر رد شده است. از آیکون قفل کنار نوار آدرس،
              مجوز Location را برای این سایت فعال کنید و صفحه را تازه‌سازی کنید.
            </p>
          ) : (
            <p>
              موقعیت مکانی فقط روی HTTPS (یا localhost) در دسترس است. آدرس سایت
              را بررسی کنید.
            </p>
          )}
        </div>
      ) : null}

      <div className="flex justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={loading}
          onClick={() => void syncFromServer()}
        >
          <RadioIcon className="size-4" />
          همگام‌سازی وضعیت
        </Button>
      </div>
    </div>
  );
}
