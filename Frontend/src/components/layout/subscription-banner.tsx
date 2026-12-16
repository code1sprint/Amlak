"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangleIcon, LockIcon, ClockIcon } from "lucide-react";

import { useLicenseStore } from "@/store/license-store";
import { useUserStore } from "@/store/user-store";
import { UserRole } from "@/types";
import { daysUntilIso, getQuotaWarningLevel } from "@/lib/license-helpers";

export function SubscriptionBanner() {
  const status = useLicenseStore((s) => s.status);
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;

  if (!status || !status.configured) return null;

  if (status.status === "suspended") {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        <div className="flex items-center gap-2 font-medium">
          <LockIcon className="h-4 w-4 shrink-0" />
          <span>اشتراک این سامانه معلق شده است. امکان ثبت تغییرات وجود ندارد.</span>
        </div>
        {isSuperAdmin ? (
          <Link href="/settings?tab=subscription" className="underline underline-offset-4 font-semibold">
            مشاهده وضعیت اشتراک
          </Link>
        ) : null}
      </div>
    );
  }

  if (status.status === "read_only" || status.status === "canceled") {
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
        <div className="flex items-center gap-2 font-medium">
          <LockIcon className="h-4 w-4 shrink-0" />
          <span>
            حالت فقط‌خواندنی فعال است: داده‌ها و خروجی‌ها در دسترس هستند اما ثبت یا ویرایش اطلاعات پس از پایان مهلت تمدید مسدود شده است.
          </span>
        </div>
        {isSuperAdmin ? (
          <Link href="/settings?tab=subscription" className="underline underline-offset-4 font-semibold">
            تمدید و بررسی اشتراک
          </Link>
        ) : null}
      </div>
    );
  }

  if (status.status === "past_due") {
    const daysLeft = daysUntilIso(status.graceEnd);
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangleIcon className="h-4 w-4 shrink-0" />
          <span>
            مهلت پرداخت اشتراک فرا رسیده است
            {daysLeft !== null ? ` (${daysLeft} روز تا تغییر به حالت فقط‌خواندنی)` : ""}.
          </span>
        </div>
        {isSuperAdmin ? (
          <Link href="/settings?tab=subscription" className="underline underline-offset-4 font-semibold">
            مدیریت اشتراک
          </Link>
        ) : null}
      </div>
    );
  }

  if (status.status === "trialing") {
    const daysLeft = daysUntilIso(status.periodEnd);
    return (
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs sm:text-sm text-sky-800 dark:text-sky-300">
        <div className="flex items-center gap-2">
          <ClockIcon className="h-4 w-4 shrink-0" />
          <span>
            دوره آزمایشی ۱۴ روزه فعال است
            {daysLeft !== null ? ` — ${daysLeft} روز باقی‌مانده` : ""}.
          </span>
        </div>
        {isSuperAdmin ? (
          <Link href="/settings?tab=subscription" className="underline underline-offset-4 font-medium">
            جزئیات اشتراک
          </Link>
        ) : null}
      </div>
    );
  }

  if (isSuperAdmin) {
    const smsLevel = status.enterpriseCustomSmsActive
      ? "none"
      : getQuotaWarningLevel(
          status.usage.smsSegmentsUsed,
          status.limits.smsSegments ?? 0,
          status.creditsRemaining.smsSegments ?? 0,
        );
    const botLevel = getQuotaWarningLevel(
      status.usage.chatbotMessagesUsed,
      status.limits.chatbotMessages ?? 0,
      status.creditsRemaining.chatbotMessages ?? 0,
    );

    if (smsLevel !== "none" || botLevel !== "none") {
      const isExceeded = smsLevel === "exceeded" || botLevel === "exceeded";
      const parts: string[] = [];
      if (smsLevel === "exceeded") parts.push("سهمیه پیامک تکمیل شد");
      else if (smsLevel === "warning") parts.push("مصرف پیامک از ۸۰٪ عبور کرد");
      if (botLevel === "exceeded") parts.push("سهمیه چت‌بات تکمیل شد");
      else if (botLevel === "warning") parts.push("مصرف چت‌بات از ۸۰٪ عبور کرد");

      return (
        <div
          className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${
            isExceeded
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangleIcon className="h-4 w-4 shrink-0" />
            <span>{parts.join(" • ")}</span>
          </div>
          <Link href="/settings?tab=subscription" className="underline underline-offset-4 font-semibold">
            مشاهده مصرف
          </Link>
        </div>
      );
    }
  }

  return null;
}
