"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  Loader2Icon,
  XCircleIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import * as assistant from "@/services/assistant-service";
import type { AssistantActionProposal } from "@/services/assistant-service";

export function ActionProposalCard({
  action,
  onUpdated,
}: {
  action: AssistantActionProposal;
  onUpdated: (updated: AssistantActionProposal) => void;
}) {
  const [submitting, setSubmitting] = React.useState<"confirm" | "cancel" | null>(null);
  const isDestructive = action.operation === "delete";
  const isPending = action.status === "PENDING";

  const handleConfirm = async () => {
    setSubmitting("confirm");
    try {
      const updated = await assistant.confirmAction(action.id);
      onUpdated(updated);
      toast.success("عملیات با موفقیت انجام شد");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "خطا در اجرای عملیات";
      toast.error(msg);
      onUpdated({ ...action, status: "FAILED", error: msg });
    } finally {
      setSubmitting(null);
    }
  };

  const handleCancel = async () => {
    setSubmitting("cancel");
    try {
      const updated = await assistant.cancelAction(action.id);
      onUpdated(updated);
      toast.info("عملیات لغو شد");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "خطا در لغو عملیات");
    } finally {
      setSubmitting(null);
    }
  };

  return (
    <div
      className={cn(
        "rounded-xl border p-3 text-xs transition-colors",
        action.status === "EXECUTED" &&
          "border-emerald-500/30 bg-emerald-500/5",
        action.status === "CANCELLED" &&
          "border-border/50 bg-muted/40 opacity-80",
        action.status === "FAILED" &&
          "border-destructive/40 bg-destructive/5",
        isPending &&
          (isDestructive
            ? "border-amber-500/40 bg-amber-500/5"
            : "border-primary/30 bg-primary/5"),
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="font-semibold text-foreground">{action.title}</div>
        {action.status === "EXECUTED" && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2Icon className="size-3.5" />
            اجرا شد
          </span>
        )}
        {action.status === "CANCELLED" && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
            <XCircleIcon className="size-3.5" />
            لغو شد
          </span>
        )}
        {action.status === "FAILED" && (
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-destructive">
            <AlertTriangleIcon className="size-3.5" />
            ناموفق
          </span>
        )}
      </div>

      <p className="mt-1 text-muted-foreground leading-relaxed">{action.summary}</p>

      {action.fields && action.fields.length > 0 && (
        <dl className="mt-2 grid grid-cols-1 gap-1 rounded-lg border border-border/40 bg-background/60 p-2 sm:grid-cols-2">
          {action.fields.map((f, idx) => (
            <div key={`${f.label}-${idx}`} className="flex items-baseline gap-1.5 min-w-0">
              <dt className="shrink-0 text-[11px] text-muted-foreground">{f.label}:</dt>
              <dd className="truncate font-medium text-foreground">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {action.error && (
        <p className="mt-2 text-[11px] text-destructive">{action.error}</p>
      )}

      {action.citation && (
        <div className="mt-2">
          <Link
            href={action.citation.href}
            className="text-xs text-primary underline-offset-2 hover:underline"
          >
            🔗 مشاهده: {action.citation.label || action.citation.entityId}
          </Link>
        </div>
      )}

      {isPending && (
        <div className="mt-3 flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant={isDestructive ? "destructive" : "default"}
            className="h-7 px-3 text-xs"
            disabled={submitting !== null}
            onClick={() => void handleConfirm()}
          >
            {submitting === "confirm" ? (
              <Loader2Icon className="size-3.5 animate-spin ml-1" />
            ) : null}
            تایید و اجرا
          </Button>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 px-2.5 text-xs"
            disabled={submitting !== null}
            onClick={() => void handleCancel()}
          >
            {submitting === "cancel" ? (
              <Loader2Icon className="size-3.5 animate-spin ml-1" />
            ) : null}
            لغو
          </Button>
        </div>
      )}
    </div>
  );
}
