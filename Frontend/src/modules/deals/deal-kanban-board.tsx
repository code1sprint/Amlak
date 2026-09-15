"use client";

/**
 * Deals Kanban board — columns by DEAL_STATUS_PIPELINE + optional CANCELLED.
 * Desktop: HTML5 drag-and-drop. All devices: explicit move Select.
 */

import * as React from "react";
import { toast } from "sonner";
import { HandshakeIcon, Loader2Icon } from "lucide-react";

import {
  DEAL_STATUS_COLORS,
  DEAL_STATUS_LABELS,
  DEAL_STATUS_PIPELINE,
} from "@/constants";
import { DealStatus, DealType, type DealListItem } from "@/types";
import * as dealService from "@/services/deal-service";
import { ApiError } from "@/services/http-client";
import { EmptyState, ListSkeleton } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DealBoardCard } from "@/modules/deals/deal-board-card";
import {
  executeDealTransition,
  moveTargetsFromStatus,
  prepareDealMove,
} from "@/modules/deals/deal-move";
import { localizeDealApiError } from "@/modules/deals/deal-schema";
import {
  DealCancelDialog,
  DealCloseConfirmDialog,
} from "@/modules/deals/deal-transition-dialogs";
import { cn } from "@/lib/utils";

const DRAG_MIME = "application/x-amlak-deal-id";

function toastDealError(err: unknown, fallback: string) {
  const raw =
    err instanceof ApiError
      ? err.message
      : err instanceof Error
        ? err.message
        : fallback;
  toast.error(localizeDealApiError(raw));
}

export interface DealKanbanBoardProps {
  search?: string;
  type?: string;
  primaryConsultantId?: string;
  canUpdate: boolean;
  consultantNameById: Map<string, string>;
  showCancelled: boolean;
  onMoved?: () => void;
}

export function DealKanbanBoard({
  search,
  type,
  primaryConsultantId,
  canUpdate,
  consultantNameById,
  showCancelled,
  onMoved,
}: DealKanbanBoardProps) {
  const [items, setItems] = React.useState<DealListItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = React.useState<DealStatus | null>(
    null,
  );
  const [draggingId, setDraggingId] = React.useState<string | null>(null);

  const [cancelOpen, setCancelOpen] = React.useState(false);
  const [cancelReason, setCancelReason] = React.useState("");
  const [cancelDealId, setCancelDealId] = React.useState<string | null>(null);
  const [closeOpen, setCloseOpen] = React.useState(false);
  const [closeDealId, setCloseDealId] = React.useState<string | null>(null);

  const columns = React.useMemo(() => {
    if (showCancelled) {
      return [...DEAL_STATUS_PIPELINE, DealStatus.CANCELLED];
    }
    return [...DEAL_STATUS_PIPELINE];
  }, [showCancelled]);

  const load = React.useCallback(async () => {
    try {
      const statuses = showCancelled
        ? [...DEAL_STATUS_PIPELINE, DealStatus.CANCELLED]
        : [...DEAL_STATUS_PIPELINE];
      const data = await dealService.getDealsForBoard({
        search: search || undefined,
        type: type || undefined,
        primaryConsultantId: primaryConsultantId || undefined,
        statuses,
      });
      return data;
    } catch (err) {
      toastDealError(err, "بارگذاری کانبان ناموفق بود");
      return [] as DealListItem[];
    }
  }, [search, type, primaryConsultantId, showCancelled]);

  React.useEffect(() => {
    let cancelled = false;
    const handle = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        const data = await load();
        if (cancelled) return;
        setItems(data);
        setLoading(false);
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, [load]);

  const byStatus = React.useMemo(() => {
    const map = new Map<DealStatus, DealListItem[]>();
    for (const status of columns) map.set(status, []);
    for (const deal of items) {
      const bucket = map.get(deal.status);
      if (bucket) bucket.push(deal);
    }
    return map;
  }, [items, columns]);

  async function applyTransition(
    dealId: string,
    toStatus: DealStatus,
    reason?: string,
  ) {
    setBusyId(dealId);
    try {
      const updated = await executeDealTransition(dealId, toStatus, reason);
      setItems((prev) => {
        const next = prev.map((d) =>
          d.id === dealId
            ? {
                ...d,
                status: updated.status,
                statusChangedAt: updated.statusChangedAt,
                updatedAt: updated.updatedAt,
                displayAmount:
                  updated.type === DealType.RENT
                    ? (updated.financials.mortgageAmount ??
                      updated.financials.rentAmount ??
                      d.displayAmount)
                    : (updated.financials.agreedPrice ?? d.displayAmount),
              }
            : d,
        );
        if (updated.status === DealStatus.CANCELLED && !showCancelled) {
          return next.filter((d) => d.id !== dealId);
        }
        return next;
      });
      toast.success(
        `وضعیت به «${DEAL_STATUS_LABELS[toStatus]}» تغییر کرد`,
      );
      onMoved?.();
    } catch (err) {
      toastDealError(err, "خطا در تغییر وضعیت");
    } finally {
      setBusyId(null);
      setCancelOpen(false);
      setCancelReason("");
      setCancelDealId(null);
      setCloseOpen(false);
      setCloseDealId(null);
    }
  }

  async function requestMove(deal: DealListItem, toStatus: DealStatus) {
    if (!canUpdate || busyId) return;
    if (deal.status === toStatus) return;

    setBusyId(deal.id);
    try {
      const gate = await prepareDealMove(deal, toStatus);
      setBusyId(null);

      switch (gate.kind) {
        case "ok":
          await applyTransition(deal.id, toStatus);
          break;
        case "cancel":
          setCancelDealId(deal.id);
          setCancelReason("");
          setCancelOpen(true);
          break;
        case "confirm-close":
          setCloseDealId(deal.id);
          setCloseOpen(true);
          break;
        case "blocked":
          toast.error(gate.blockers[0] ?? "پیش‌نیاز تغییر وضعیت کامل نیست");
          break;
        case "forbidden":
        case "invalid":
          toast.error(gate.message);
          break;
      }
    } catch (err) {
      setBusyId(null);
      toastDealError(err, "خطا در آماده‌سازی انتقال");
    }
  }

  function onCardDragStart(
    e: React.DragEvent<HTMLDivElement>,
    deal: DealListItem,
  ) {
    if (!canUpdate) {
      e.preventDefault();
      return;
    }
    e.dataTransfer.setData(DRAG_MIME, deal.id);
    e.dataTransfer.setData("text/plain", deal.id);
    e.dataTransfer.effectAllowed = "move";
    setDraggingId(deal.id);
  }

  function onCardDragEnd() {
    setDraggingId(null);
    setDragOverStatus(null);
  }

  function onColumnDragOver(
    e: React.DragEvent<HTMLDivElement>,
    status: DealStatus,
  ) {
    if (!canUpdate) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDragOverStatus(status);
  }

  function onColumnDrop(
    e: React.DragEvent<HTMLDivElement>,
    status: DealStatus,
  ) {
    e.preventDefault();
    setDragOverStatus(null);
    const id =
      e.dataTransfer.getData(DRAG_MIME) ||
      e.dataTransfer.getData("text/plain");
    setDraggingId(null);
    if (!id) return;
    const deal = items.find((d) => d.id === id);
    if (!deal) return;
    void requestMove(deal, status);
  }

  if (loading && items.length === 0) {
    return <ListSkeleton items={4} />;
  }

  if (!loading && items.length === 0) {
    return (
      <EmptyState
        icon={HandshakeIcon}
        title="معامله‌ای برای نمایش نیست"
        description="با فیلترهای فعلی پرونده‌ای در پایپ‌لاین نیست."
      />
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="show-scrollbar flex min-w-0 gap-3 overflow-x-auto overscroll-x-contain pb-3">
        {columns.map((status) => {
          const columnItems = byStatus.get(status) ?? [];
          const isOver = dragOverStatus === status;
          return (
            <div
              key={status}
              className={cn(
                "flex w-[min(18rem,80vw)] shrink-0 flex-col rounded-xl bg-muted/30 ring-1 ring-foreground/10",
                isOver && "ring-2 ring-primary",
              )}
              onDragOver={(e) => onColumnDragOver(e, status)}
              onDragLeave={() =>
                setDragOverStatus((cur) => (cur === status ? null : cur))
              }
              onDrop={(e) => onColumnDrop(e, status)}
            >
              <div className="sticky top-0 z-[1] flex items-center justify-between gap-2 border-b border-border/50 bg-card/90 px-3 py-2 backdrop-blur-sm">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {DEAL_STATUS_LABELS[status]}
                  </p>
                  <p
                    className={cn(
                      "mt-0.5 inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                      DEAL_STATUS_COLORS[status],
                    )}
                  >
                    {columnItems.length} مورد
                  </p>
                </div>
              </div>

              <div className="show-scrollbar flex max-h-[min(70vh,40rem)] flex-col gap-2 overflow-y-auto overscroll-y-contain p-2">
                {columnItems.length === 0 ? (
                  <p className="px-1 py-6 text-center text-xs text-muted-foreground">
                    خالی
                  </p>
                ) : (
                  columnItems.map((deal) => {
                    const targets = moveTargetsFromStatus(deal.status);
                    const busy = busyId === deal.id;
                    return (
                      <DealBoardCard
                        key={deal.id}
                        deal={deal}
                        consultantName={consultantNameById.get(
                          deal.primaryConsultantId,
                        )}
                        draggable={canUpdate && !busy}
                        canMove={canUpdate}
                        className={cn(
                          draggingId === deal.id && "opacity-60",
                          busy && "pointer-events-none opacity-70",
                        )}
                        onDragStart={(e) => onCardDragStart(e, deal)}
                        onDragEnd={onCardDragEnd}
                        footer={
                          canUpdate && targets.length > 0 ? (
                            <div className="pt-1">
                              <Select
                                key={`${deal.id}-${deal.status}-${busy ? "b" : "i"}`}
                                onValueChange={(v) => {
                                  if (!v) return;
                                  void requestMove(deal, v as DealStatus);
                                }}
                                items={targets.map((st) => ({
                                  value: st,
                                  label: DEAL_STATUS_LABELS[st],
                                }))}
                                disabled={busy}
                              >
                                <SelectTrigger size="sm" className="w-full">
                                  <SelectValue placeholder="انتقال به…" />
                                </SelectTrigger>
                                <SelectContent>
                                  {targets.map((st) => (
                                    <SelectItem key={st} value={st}>
                                      {DEAL_STATUS_LABELS[st]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {busy ? (
                                <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
                                  <Loader2Icon className="size-3 animate-spin" />
                                  در حال انتقال…
                                </p>
                              ) : null}
                            </div>
                          ) : null
                        }
                      />
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {canUpdate ? (
        <p className="text-xs text-muted-foreground">
          کارت را بکشید یا از «انتقال به…» استفاده کنید. لغو نیاز به دلیل دارد.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          فقط مشاهده — برای جابه‌جایی مجوز به‌روزرسانی معاملات لازم است.
        </p>
      )}

      <DealCancelDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          setCancelOpen(open);
          if (!open) setCancelDealId(null);
        }}
        reason={cancelReason}
        onReasonChange={setCancelReason}
        busy={busyId != null}
        onConfirm={() => {
          if (!cancelDealId) return;
          void applyTransition(
            cancelDealId,
            DealStatus.CANCELLED,
            cancelReason.trim(),
          );
        }}
      />

      <DealCloseConfirmDialog
        open={closeOpen}
        onCancel={() => {
          setCloseOpen(false);
          setCloseDealId(null);
        }}
        onConfirm={() => {
          if (!closeDealId) return;
          void applyTransition(closeDealId, DealStatus.CLOSED);
        }}
      />
    </div>
  );
}

/** Small control used by the deals page header area. */
export function DealKanbanCancelledToggle({
  show,
  onChange,
}: {
  show: boolean;
  onChange: (show: boolean) => void;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={show ? "secondary" : "outline"}
      onClick={() => onChange(!show)}
      aria-pressed={show}
    >
      {show ? "مخفی کردن لغوشده" : "نمایش لغوشده"}
    </Button>
  );
}
