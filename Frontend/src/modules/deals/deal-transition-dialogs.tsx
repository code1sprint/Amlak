"use client";

/**
 * Cancel-reason + close-confirm dialogs shared by Deal detail and Kanban.
 */

import * as React from "react";
import { Loader2Icon } from "lucide-react";

import { ConfirmDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

export interface DealCancelDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason: string;
  onReasonChange: (value: string) => void;
  busy?: boolean;
  onConfirm: () => void;
}

export function DealCancelDialog({
  open,
  onOpenChange,
  reason,
  onReasonChange,
  busy = false,
  onConfirm,
}: DealCancelDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>لغو معامله</DialogTitle>
          <DialogDescription>
            دلیل لغو را وارد کنید (حداقل ۳ کاراکتر).
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          rows={3}
          placeholder="مثلاً انصراف خریدار"
        />
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={busy}
          >
            انصراف
          </Button>
          <Button
            variant="destructive"
            disabled={busy || reason.trim().length < 3}
            onClick={onConfirm}
          >
            {busy ? <Loader2Icon className="size-4 animate-spin" /> : null}
            تأیید لغو
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export interface DealCloseConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DealCloseConfirmDialog({
  open,
  onCancel,
  onConfirm,
}: DealCloseConfirmDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      onCancel={onCancel}
      onConfirm={onConfirm}
      title="بستن معامله؟"
      description="پس از بستن، وضعیت معامله نهایی می‌شود و دیگر قابل تغییر نخواهد بود."
      confirmText="بستن معامله"
      cancelText="انصراف"
    />
  );
}
