"use client";

/**
 * Confirmation modal before sending appointment SMS (cost-aware).
 * Shows customer + staff (consultant / super admin) recipients when planned.
 */

import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import * as React from "react";
import { Loader2Icon, LockIcon, MessageSquareWarningIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { SmsPreviewResponse } from "@/services/sms-service";
import { formatJalaliDateTime } from "@/lib/jalali";
import { cn } from "@/lib/utils";

export interface SmsConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  preview: SmsPreviewResponse | null;
  loading?: boolean;
  confirming?: boolean;
  onConfirm: () => void;
  /** Optional datetime shown in the summary (Jalali-ready ISO). */
  appointmentLabel?: string;
  customerLabel?: string;
}

const ROLE_LABELS: Record<string, string> = {
  consultant: "مشاور",
  super_admin: "مدیر ارشد",
  consultant_partner: "همکار مسئول مشتری",
};

const PARTY_ROLE_LABELS: Record<string, string> = {
  SELLER: "فروشنده",
  LANDLORD: "موجر",
  BUYER: "خریدار",
  TENANT: "مستأجر",
  OTHER: "سایر",
};

function MetaRow({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-0.5 sm:flex-row sm:items-start sm:justify-between sm:gap-3",
        className,
      )}
    >
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 break-words font-medium sm:text-left">
        {children}
      </span>
    </div>
  );
}

export function SmsConfirmDialog({
  open,
  onOpenChange,
  preview,
  loading,
  confirming,
  onConfirm,
  appointmentLabel,
  customerLabel,
}: SmsConfirmDialogProps) {
  const staffSending =
    preview?.staffRecipients?.filter((r) => r.willSend) ?? [];
  const staffSkipped =
    preview?.staffRecipients?.filter((r) => !r.willSend && r.skippedReason) ??
    [];
  const hasStaffPreview = Boolean(
    (preview?.staffBodyPreview || preview?.consultantBodyPreview) &&
      (staffSending.length > 0 ||
        preview?.willSendConsultant ||
        preview?.willSendSuperAdmins),
  );

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="flex max-h-[min(76vh,calc(100dvh-7.5rem))] w-full sm:w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <ResponsiveDialogHeader className="shrink-0 gap-1.5 px-3 pt-3 pe-10 sm:gap-2 sm:px-4 sm:pt-4">
          <ResponsiveDialogTitle className="flex items-center gap-2 text-sm sm:text-base">
            <MessageSquareWarningIcon className="size-4 shrink-0 text-amber-600 sm:size-5" />
            تأیید ارسال پیامک
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription className="text-xs sm:text-sm">
            تا سه گیرنده ممکن است (مشتری، مشاور، مدیر ارشد) — جزئیات و هزینه را
            قبل از تأیید بررسی کنید.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-2.5 sm:px-4 sm:py-3">
          {loading || !preview ? (
            <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground sm:py-10">
              <Loader2Icon className="size-5 animate-spin" />
              در حال آماده‌سازی پیش‌نمایش…
            </div>
          ) : (
            <div className="space-y-3 text-xs sm:space-y-3.5 sm:text-sm">
              {preview.reminderSkippedNear ? (
                <p className="rounded-lg border border-red-500/50 bg-red-500/10 px-2.5 py-2 text-red-700 dark:text-red-300">
                  چون زمان تنظیم‌شده حداقل یک ساعت آینده نیست (کمتر از یک ساعت
                  مانده)، فقط <strong>یک</strong> پیامک ارسال می‌شود — پیامک
                  تأیید فوری. یادآوری یک‌ساعت‌قبل زمان‌بندی نخواهد شد.
                </p>
              ) : null}

              {preview.warning && !preview.reminderSkippedNear ? (
                <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-amber-800 dark:text-amber-200">
                  {preview.warning}
                </p>
              ) : null}

              <div className="grid gap-1.5 rounded-lg border p-2.5 sm:gap-2 sm:p-3">
                {customerLabel ? (
                  <MetaRow label="مشتری">{customerLabel}</MetaRow>
                ) : null}
                <MetaRow label={preview.secondPartyName || preview.secondPartyMobile ? "گیرنده طرف اول" : "گیرنده (مشتری)"}>{preview.recipientName}</MetaRow>
                <MetaRow label={preview.secondPartyName || preview.secondPartyMobile ? "موبایل طرف اول" : "موبایل مشتری"}>
                  {preview.mobile?.includes("*") || preview.mobile === "PROTECTED" ? (
                    <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                      <LockIcon className="size-3 text-amber-600 dark:text-amber-400" />
                      شماره محفوظ نزد آژانس
                    </span>
                  ) : (
                    <span dir="ltr">{preview.mobile}</span>
                  )}
                </MetaRow>

                {preview.secondPartyName || preview.secondPartyMobile ? (
                  <div className="space-y-1 border-t pt-2">
                    <MetaRow label="گیرنده طرف دوم">
                      {preview.secondPartyName || "طرف دوم"}
                      {preview.secondPartyRole ? (
                        <span className="mr-1 text-[11px] text-muted-foreground">
                          ({PARTY_ROLE_LABELS[preview.secondPartyRole] ?? preview.secondPartyRole})
                        </span>
                      ) : null}
                    </MetaRow>
                    <MetaRow label="موبایل طرف دوم">
                      {preview.secondPartyMobile?.includes("*") || preview.secondPartyMobile === "PROTECTED" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <LockIcon className="size-3 text-amber-600 dark:text-amber-400" />
                          شماره محفوظ نزد آژانس
                        </span>
                      ) : preview.secondPartyMobile ? (
                        <span dir="ltr">{preview.secondPartyMobile}</span>
                      ) : (
                        <span className="text-muted-foreground">ثبت نشده</span>
                      )}
                    </MetaRow>
                    {preview.secondPartySkippedReason ? (
                      <p className="text-[11px] text-amber-700 dark:text-amber-300">
                        {preview.secondPartySkippedReason}
                      </p>
                    ) : null}
                  </div>
                ) : null}

                {staffSending.length > 0 ? (
                  <div className="space-y-1.5 border-t pt-2">
                    <p className="text-[11px] font-medium text-muted-foreground sm:text-xs">
                      گیرندگان کارکنان ({staffSending.length})
                    </p>
                    {staffSending.map((r) => (
                      <MetaRow
                        key={`${r.role}-${r.mobile}-${r.name}`}
                        label={ROLE_LABELS[r.role] ?? r.role}
                      >
                        {r.name}
                        {r.mobile ? (
                          <span
                            className="mt-0.5 block text-[11px] font-normal text-muted-foreground sm:text-xs"
                            dir="ltr"
                          >
                            {r.mobile}
                          </span>
                        ) : null}
                      </MetaRow>
                    ))}
                  </div>
                ) : null}

                {staffSkipped.length > 0 ? (
                  <div className="space-y-1 border-t pt-2">
                    {staffSkipped.map((r) => (
                      <MetaRow
                        key={`skip-${r.role}-${r.name}-${r.skippedReason}`}
                        label={ROLE_LABELS[r.role] ?? "کارکنان"}
                      >
                        <span className="text-[11px] font-normal text-amber-700 sm:text-xs dark:text-amber-300">
                          {r.skippedReason}
                        </span>
                      </MetaRow>
                    ))}
                  </div>
                ) : null}

                {appointmentLabel ? (
                  <MetaRow label="تاریخ و ساعت" className="border-t pt-2">
                    {appointmentLabel}
                  </MetaRow>
                ) : null}
                <MetaRow label="قالب مشتری">{preview.templateId}</MetaRow>
                {hasStaffPreview || staffSending.length > 0 ? (
                  <MetaRow label="قالب کارکنان">
                    {preview.staffTemplateId}
                  </MetaRow>
                ) : null}
                <MetaRow label="تأیید فوری">
                  <span className="font-normal">
                    {preview.willSendConfirm ? "بله" : "خیر"}
                  </span>
                </MetaRow>
                <MetaRow label="یادآوری ۱ ساعته">
                  <span className="font-normal">
                    {preview.willSendReminder
                      ? preview.reminderAt
                        ? formatJalaliDateTime(preview.reminderAt)
                        : "بله"
                      : "خیر"}
                  </span>
                </MetaRow>
                <p className="text-[11px] text-muted-foreground sm:text-xs">
                  {preview.estimatedCostHint}
                </p>
              </div>

              <div>
                <p className="mb-1 font-medium sm:mb-1.5">
                  پیش‌نمایش پیام ({preview.secondPartyName || preview.secondPartyMobile ? "طرف اول" : "مشتری"})
                </p>
                <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-2 text-[11px] leading-relaxed sm:max-h-36 sm:p-2.5 sm:text-xs">
                  {preview.bodyPreview}
                </pre>
              </div>

              {preview.secondPartyBodyPreview ? (
                <div>
                  <p className="mb-1 font-medium sm:mb-1.5">
                    پیش‌نمایش پیام (طرف دوم{preview.secondPartyName ? ` / ${preview.secondPartyName}` : ""})
                  </p>
                  <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-2 text-[11px] leading-relaxed sm:max-h-36 sm:p-2.5 sm:text-xs">
                    {preview.secondPartyBodyPreview}
                  </pre>
                </div>
              ) : null}
              {hasStaffPreview ? (
                <div>
                  <p className="mb-1 font-medium sm:mb-1.5">
                    پیش‌نمایش پیام (کارکنان)
                  </p>
                  <pre className="max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg border bg-muted/40 p-2 text-[11px] leading-relaxed sm:max-h-36 sm:p-2.5 sm:text-xs">
                    {preview.staffBodyPreview || preview.consultantBodyPreview}
                  </pre>
                </div>
              ) : null}
            </div>
          )}
        </div>

        <ResponsiveDialogFooter className="mx-0 mb-0 shrink-0 gap-2 rounded-b-xl px-3 py-2.5 sm:mx-0 sm:mb-0 sm:flex-row sm:justify-end sm:gap-2 sm:px-4 sm:py-3">
          <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            انصراف
          </Button>
          <Button
            type="button"
            className="w-full sm:w-auto"
            onClick={onConfirm}
            disabled={
              confirming ||
              loading ||
              !preview ||
              (!preview.willSendConfirm && !preview.willSendReminder)
            }
          >
            {confirming ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                در حال ارسال…
              </>
            ) : (
              "بله، ارسال شود"
            )}
          </Button>
        </ResponsiveDialogFooter>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
