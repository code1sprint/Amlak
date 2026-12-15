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
import {
  DealStatus,
  DealType,
  normalizeDealStatus,
  type DealListItem,
} from "@/types";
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
import {
  countDealsByStage,
  resolveActiveKanbanStage,
} from "@/modules/deals/kanban-mobile-state";
import { toPersianDigits } from "@/lib/jalali";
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
  currentUserId?: string;
  currentUserRole?: string;
  onMoved?: () => void;
}

export function DealKanbanBoard({
  search,
  type,
  primaryConsultantId,
  canUpdate,
  consultantNameById,
  showCancelled,
  currentUserId,
  currentUserRole,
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
      const bucket = map.get(normalizeDealStatus(deal.status));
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
      const gate = await prepareDealMove(deal, toStatus, {
        userId: currentUserId,
        role: currentUserRole,
      });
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
    <DealKanbanBoardView
      columns={columns}
      byStatus={byStatus}
      canUpdate={canUpdate}
      consultantNameById={consultantNameById}
      busyId={busyId}
      draggingId={draggingId}
      dragOverStatus={dragOverStatus}
      onColumnDragOver={onColumnDragOver}
      onColumnDragLeave={(status) =>
        setDragOverStatus((cur) => (cur === status ? null : cur))
      }
      onColumnDrop={onColumnDrop}
      onCardDragStart={onCardDragStart}
      onCardDragEnd={onCardDragEnd}
      onRequestMove={requestMove}
      cancelOpen={cancelOpen}
      setCancelOpen={setCancelOpen}
      cancelReason={cancelReason}
      setCancelReason={setCancelReason}
      setCancelDealId={setCancelDealId}
      closeOpen={closeOpen}
      setCloseOpen={setCloseOpen}
      setCloseDealId={setCloseDealId}
      cancelDealId={cancelDealId}
      closeDealId={closeDealId}
      applyTransition={applyTransition}
    />
  );
}

interface DealKanbanBoardViewProps {
  columns: DealStatus[];
  byStatus: Map<DealStatus, DealListItem[]>;
  canUpdate: boolean;
  consultantNameById: Map<string, string>;
  busyId: string | null;
  draggingId: string | null;
  dragOverStatus: DealStatus | null;
  onColumnDragOver: (
    e: React.DragEvent<HTMLDivElement>,
    status: DealStatus,
  ) => void;
  onColumnDragLeave: (status: DealStatus) => void;
  onColumnDrop: (
    e: React.DragEvent<HTMLDivElement>,
    status: DealStatus,
  ) => void;
  onCardDragStart: (
    e: React.DragEvent<HTMLDivElement>,
    deal: DealListItem,
  ) => void;
  onCardDragEnd: () => void;
  onRequestMove: (deal: DealListItem, toStatus: DealStatus) => void;
  cancelOpen: boolean;
  setCancelOpen: (open: boolean) => void;
  cancelReason: string;
  setCancelReason: (reason: string) => void;
  setCancelDealId: (id: string | null) => void;
  closeOpen: boolean;
  setCloseOpen: (open: boolean) => void;
  setCloseDealId: (id: string | null) => void;
  cancelDealId: string | null;
  closeDealId: string | null;
  applyTransition: (
    dealId: string,
    toStatus: DealStatus,
    reason?: string,
  ) => Promise<void>;
}

function DealKanbanBoardView({
  columns,
  byStatus,
  canUpdate,
  consultantNameById,
  busyId,
  draggingId,
  dragOverStatus,
  onColumnDragOver,
  onColumnDragLeave,
  onColumnDrop,
  onCardDragStart,
  onCardDragEnd,
  onRequestMove,
  cancelOpen,
  setCancelOpen,
  cancelReason,
  setCancelReason,
  setCancelDealId,
  closeOpen,
  setCloseOpen,
  setCloseDealId,
  cancelDealId,
  closeDealId,
  applyTransition,
}: DealKanbanBoardViewProps) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const columnRefs = React.useRef<Map<DealStatus, HTMLDivElement>>(new Map());
  const [activeJump, setActiveJump] = React.useState<DealStatus>(columns[0]!);
  const [mobileStage, setMobileStage] = React.useState<DealStatus>(columns[0]!);
  const [finePointer, setFinePointer] = React.useState(false);

  const resolvedMobileStage = resolveActiveKanbanStage(mobileStage, columns);
  const stageCounts = React.useMemo(() => {
    const allItems: DealListItem[] = [];
    for (const st of columns) {
      allItems.push(...(byStatus.get(st) ?? []));
    }
    return countDealsByStage(allItems, columns);
  }, [byStatus, columns]);

  React.useEffect(() => {
    const mq = window.matchMedia("(hover: hover) and (pointer: fine)");
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  React.useEffect(() => {
    if (!columns.includes(activeJump)) {
      setActiveJump(columns[0]!);
    }
  }, [columns, activeJump]);

  const scrollToColumn = React.useCallback((status: DealStatus) => {
    const node = columnRefs.current.get(status);
    if (!node) return;
    node.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
    setActiveJump(status);
  }, []);

  React.useEffect(() => {
    const root = scrollerRef.current;
    if (!root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (!visible) return;
        const status = (visible.target as HTMLElement).dataset.status as
          | DealStatus
          | undefined;
        if (status) setActiveJump(status);
      },
      {
        root,
        threshold: [0.35, 0.55, 0.75],
        rootMargin: "0px -20% 0px -20%",
      },
    );

    for (const status of columns) {
      const node = columnRefs.current.get(status);
      if (node) observer.observe(node);
    }

    return () => observer.disconnect();
  }, [columns]);

  return (
    <div className="min-w-0 space-y-3">
      {/* Mobile (< md): single-column stage tabs with full-width deal cards */}
      <div className="space-y-3 md:hidden">
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
          {columns.map((status) => {
            const count = stageCounts[status] ?? 0;
            const active = resolvedMobileStage === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => setMobileStage(status)}
                className={cn(
                  "inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                <span>{DEAL_STATUS_LABELS[status]}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums",
                    active
                      ? "bg-primary-foreground/20 text-primary-foreground"
                      : "bg-muted text-foreground",
                  )}
                >
                  {toPersianDigits(count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="space-y-2.5">
          {(byStatus.get(resolvedMobileStage) ?? []).length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 px-4 py-8 text-center text-xs text-muted-foreground">
              در مرحلهٔ «{DEAL_STATUS_LABELS[resolvedMobileStage]}» پرونده‌ای نیست.
            </div>
          ) : (
            (byStatus.get(resolvedMobileStage) ?? []).map((deal) => {
              const targets = moveTargetsFromStatus(deal.status);
              const busy = busyId === deal.id;
              return (
                <DealBoardCard
                  key={deal.id}
                  deal={deal}
                  consultantName={consultantNameById.get(
                    deal.primaryConsultantId,
                  )}
                  draggable={false}
                  canMove={canUpdate}
                  className={cn(busy && "pointer-events-none opacity-70")}
                  footer={
                    canUpdate && targets.length > 0 ? (
                      <div className="pt-1.5">
                        <Select
                          key={`m-${deal.id}-${deal.status}-${busy ? "b" : "i"}`}
                          onValueChange={(v) => {
                            if (!v) return;
                            void onRequestMove(deal, v as DealStatus);
                          }}
                          items={targets.map((st) => ({
                            value: st,
                            label: DEAL_STATUS_LABELS[st],
                          }))}
                          disabled={busy}
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue placeholder="انتقال به مرحله…" />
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

      {/* Tablet column jumpers (md..lg) */}
      <div className="-mx-1 hidden gap-1.5 overflow-x-auto px-1 pb-0.5 md:flex xl:hidden">
        {columns.map((status) => {
          const count = byStatus.get(status)?.length ?? 0;
          const active = activeJump === status;
          return (
            <button
              key={status}
              type="button"
              onClick={() => scrollToColumn(status)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/70",
              )}
            >
              <span className="max-w-[9rem] truncate">
                {DEAL_STATUS_LABELS[status]}
              </span>
              <span
                className={cn(
                  "rounded-md px-1 py-px text-[10px] tabular-nums",
                  active ? "bg-primary-foreground/20" : "bg-background/60",
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Full-bleed horizontal board within page padding (md+) */}
      <div className="-mx-4 hidden min-w-0 md:-mx-6 md:block lg:-mx-8">
        <div
          ref={scrollerRef}
          className="show-scrollbar flex snap-x snap-mandatory gap-2.5 overflow-x-auto overscroll-x-contain px-4 pb-3 touch-pan-x sm:gap-3 md:px-6 lg:px-8"
        >
          {columns.map((status) => {
            const columnItems = byStatus.get(status) ?? [];
            const isOver = dragOverStatus === status;
            return (
              <div
                key={status}
                ref={(node) => {
                  if (node) columnRefs.current.set(status, node);
                  else columnRefs.current.delete(status);
                }}
                data-status={status}
                className={cn(
                  "flex w-[min(16.5rem,82vw)] shrink-0 snap-center flex-col rounded-xl bg-muted/30 ring-1 ring-foreground/10 sm:w-[min(17.5rem,70vw)] sm:snap-start md:w-72 lg:w-[17.5rem] xl:w-72",
                  isOver && "ring-2 ring-primary",
                )}
                onDragOver={(e) => onColumnDragOver(e, status)}
                onDragLeave={() => onColumnDragLeave(status)}
                onDrop={(e) => onColumnDrop(e, status)}
              >
                <div className="sticky top-0 z-[1] flex items-center justify-between gap-2 border-b border-border/50 bg-card/90 px-2.5 py-2 backdrop-blur-sm sm:px-3">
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

                <div className="show-scrollbar flex max-h-[min(58dvh,28rem)] flex-col gap-2 overflow-y-auto overscroll-y-contain p-2 sm:max-h-[min(62dvh,34rem)] md:max-h-[min(68dvh,38rem)] xl:max-h-[min(70vh,40rem)]">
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
                          draggable={canUpdate && !busy && finePointer}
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
                                    void onRequestMove(deal, v as DealStatus);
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
      </div>

      {canUpdate ? (
        <p className="text-xs leading-relaxed text-muted-foreground">
          <span className="md:hidden">
            برای جابه‌جایی از «انتقال به…» استفاده کنید. لغو نیاز به دلیل دارد.
          </span>
          <span className="hidden md:inline">
            کارت را بکشید یا از «انتقال به…» استفاده کنید. لغو نیاز به دلیل دارد.
          </span>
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
      className="w-full sm:w-auto"
      onClick={() => onChange(!show)}
      aria-pressed={show}
    >
      {show ? "مخفی کردن لغوشده" : "نمایش لغوشده"}
    </Button>
  );
}
