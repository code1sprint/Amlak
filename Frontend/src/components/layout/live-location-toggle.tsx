"use client";

import * as React from "react";
import Link from "next/link";
import { MapPinIcon } from "lucide-react";
import { toast } from "sonner";

import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { isLiveStatus, requestBrowserGeolocation } from "@/lib/live-location";
import { useLiveLocationStore } from "@/store/live-location-store";
import { ApiError } from "@/services/http-client";

/**
 * Compact navbar toggle for «موقعیت زنده».
 * Shares state with Settings via the live-location Zustand store.
 */
export function LiveLocationToggle() {
  const enabled = useLiveLocationStore((s) => s.enabled);
  const status = useLiveLocationStore((s) => s.status);
  const mutating = useLiveLocationStore((s) => s.mutating);
  const synced = useLiveLocationStore((s) => s.synced);
  const setEnabled = useLiveLocationStore((s) => s.setEnabled);
  const setPermission = useLiveLocationStore((s) => s.setPermission);
  const permission = useLiveLocationStore((s) => s.permission);

  const live = enabled && isLiveStatus(status);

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
        // granted / timeout / unavailable → still enable; tracker keeps retrying.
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
          : checked
            ? "فعال‌سازی ناموفق بود"
            : "غیرفعال‌سازی ناموفق بود",
      );
    }
  }

  return (
    <div className="flex items-center gap-1.5 rounded-md px-1.5 py-0.5">
      <Link
        href="/settings?tab=location"
        className="hidden items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
        title="تنظیمات موقعیت مکانی"
      >
        <span className="relative inline-flex">
          <MapPinIcon className="size-3.5" />
          {live ? (
            <span className="absolute -end-0.5 -top-0.5 flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/70 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
          ) : null}
        </span>
        <span className="whitespace-nowrap">موقعیت زنده</span>
      </Link>
      <Switch
        checked={enabled}
        disabled={mutating || !synced}
        onCheckedChange={(v) => void handleToggle(Boolean(v))}
        aria-label="موقعیت زنده"
        className={cn(live && "data-[state=checked]:bg-emerald-600")}
      />
    </div>
  );
}

/** Profile Dropdown item for toggling live location. */
export function LiveLocationMenuItem() {
  const enabled = useLiveLocationStore((s) => s.enabled);
  const status = useLiveLocationStore((s) => s.status);
  const mutating = useLiveLocationStore((s) => s.mutating);
  const synced = useLiveLocationStore((s) => s.synced);
  const setEnabled = useLiveLocationStore((s) => s.setEnabled);
  const setPermission = useLiveLocationStore((s) => s.setPermission);
  const permission = useLiveLocationStore((s) => s.permission);

  const live = enabled && isLiveStatus(status);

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
          : checked
            ? "فعال‌سازی ناموفق بود"
            : "غیرفعال‌سازی ناموفق بود",
      );
    }
  }

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      className="flex items-center justify-between rounded-lg px-2.5 py-2 hover:bg-muted/50 transition-colors"
    >
      <div className="flex items-center gap-2.5">
        <span className="relative inline-flex">
          <MapPinIcon className="size-4 text-muted-foreground" />
          {live ? (
            <span className="absolute -end-0.5 -top-0.5 flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-500/70 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
          ) : null}
        </span>
        <div className="flex flex-col">
          <Link
            href="/settings?tab=location"
            className="text-xs font-medium text-foreground hover:underline"
          >
            موقعیت مکانی زنده
          </Link>
          <span className="text-[10px] text-muted-foreground">
            {live ? "در حال ارسال به همکاران" : "غیرفعال"}
          </span>
        </div>
      </div>
      <Switch
        checked={enabled}
        disabled={mutating || !synced}
        onCheckedChange={(v) => void handleToggle(Boolean(v))}
        aria-label="فعال‌سازی موقعیت زنده"
        className={cn(live && "data-[state=checked]:bg-emerald-600")}
      />
    </div>
  );
}
