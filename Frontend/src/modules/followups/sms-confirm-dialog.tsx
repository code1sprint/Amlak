"use client";

/**
 * Confirmation modal before sending appointment SMS (cost-aware).
 * Shows customer + staff (consultant / super admin) recipients when planned.
 */

import * as React from "react";
import { Loader2Icon, MessageSquareWarningIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SmsPreviewResponse } from "@/services/sms-service";
import { formatJalaliDateTime } from "@/lib/jalali";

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
};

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
      (staffSending.length > 0 || preview?.willSendConsultant || preview?.willSendSuperAdmins),
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquareWarningIcon className="size-5 text-amber-600" />
            تأیید ارسال پیامک
          </DialogTitle>
          <DialogDescription>
            مطمئنی ارسال بشه؟ تا سه گیرنده ممکن است (مشتری، مشاور، مدیر ارشد) —
            جزئیات و هزینه را قبل از تأیید بررسی کنید.
          </DialogDescription>
        </DialogHeader>

        {loading || !preview ? (
          <div className="flex items-center justify-center gap-2 py-10 text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin" />
            در حال آماده‌سازی پیش‌نمایش…
          </div>
        ) : (
          <div className="space-y-4 text-sm">
            {preview.reminderSkippedNear ? (
              <p className="rounded-lg border border-red-500/50 bg-red-500/10 px-3 py-2 text-red-700 dark:text-red-300">
                چون زمان تنظیم‌شده حداقل یک ساعت آینده نیست (کمتر از یک ساعت
                مانده)، فقط <strong>یک</strong> پیامک ارسال می‌شود — پیامک تأیید
                فوری. یادآوری یک‌ساعت‌قبل زمان‌بندی نخواهد شد.
              </p>
            ) : null}

            {preview.warning && !preview.reminderSkippedNear ? (
              <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-800 dark:text-amber-200">
                {preview.warning}
              </p>
            ) : null}

            <div className="grid gap-2 rounded-lg border p-3">
              {customerLabel ? (
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">مشتری</span>
                  <span className="font-medium">{customerLabel}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">گیرنده (مشتری)</span>
                <span className="font-medium">{preview.recipientName}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">موبایل مشتری</span>
                <span className="font-medium" dir="ltr">
                  {preview.mobile}
                </span>
              </div>

              {staffSending.length > 0 ? (
                <div className="space-y-1.5 border-t pt-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    گیرندگان کارکنان ({staffSending.length})
                  </p>
                  {staffSending.map((r) => (
                    <div
                      key={`${r.role}-${r.mobile}-${r.name}`}
                      className="flex justify-between gap-3"
                    >
                      <span className="text-muted-foreground">
                        {ROLE_LABELS[r.role] ?? r.role}
                      </span>
                      <span className="text-left font-medium">
                        {r.name}
                        {r.mobile ? (
                          <span
                            className="mt-0.5 block text-xs text-muted-foreground"
                            dir="ltr"
                          >
                            {r.mobile}
                          </span>
                        ) : null}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {staffSkipped.length > 0 ? (
                <div className="space-y-1 border-t pt-2">
                  {staffSkipped.map((r) => (
                    <div
                      key={`skip-${r.role}-${r.name}-${r.skippedReason}`}
                      className="flex justify-between gap-3"
                    >
                      <span className="text-muted-foreground">
                        {ROLE_LABELS[r.role] ?? "کارکنان"}
                      </span>
                      <span className="text-xs text-amber-700 dark:text-amber-300">
                        {r.skippedReason}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null}

              {appointmentLabel ? (
                <div className="flex justify-between gap-3 border-t pt-2">
                  <span className="text-muted-foreground">تاریخ و ساعت</span>
                  <span className="font-medium">{appointmentLabel}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">قالب مشتری</span>
                <span className="font-medium">{preview.templateId}</span>
              </div>
              {hasStaffPreview || staffSending.length > 0 ? (
                <div className="flex justify-between gap-3">
                  <span className="text-muted-foreground">قالب کارکنان</span>
                  <span className="font-medium">{preview.staffTemplateId}</span>
                </div>
              ) : null}
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">تأیید فوری</span>
                <span>{preview.willSendConfirm ? "بله" : "خیر"}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-muted-foreground">یادآوری ۱ ساعته</span>
                <span>
                  {preview.willSendReminder
                    ? preview.reminderAt
                      ? formatJalaliDateTime(preview.reminderAt)
                      : "بله"
                    : "خیر"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {preview.estimatedCostHint}
              </p>
            </div>

            <div>
              <p className="mb-1.5 font-medium">پیش‌نمایش پیام (مشتری)</p>
              <pre className="whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
                {preview.bodyPreview}
              </pre>
            </div>
            {hasStaffPreview ? (
              <div>
                <p className="mb-1.5 font-medium">پیش‌نمایش پیام (کارکنان)</p>
                <pre className="whitespace-pre-wrap rounded-lg border bg-muted/40 p-3 text-xs leading-relaxed">
                  {preview.staffBodyPreview || preview.consultantBodyPreview}
                </pre>
              </div>
            ) : null}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={confirming}
          >
            انصراف
          </Button>
          <Button
            type="button"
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
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
