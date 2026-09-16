"use client";

/**
 * Compact deal card for Kanban columns (and reusable list snippets).
 */

import * as React from "react";
import Link from "next/link";
import { GripVerticalIcon } from "lucide-react";

import {
  DEAL_STATUS_COLORS,
  DEAL_STATUS_LABELS,
  DEAL_TYPE_LABELS,
} from "@/constants";
import type { DealListItem } from "@/types";
import { StatusBadge } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { formatCurrency } from "@/utils/format";
import { cn } from "@/lib/utils";

export interface DealBoardCardProps {
  deal: DealListItem;
  consultantName?: string;
  /** When true, show a drag handle affordance (desktop DnD). */
  draggable?: boolean;
  canMove?: boolean;
  className?: string;
  onDragStart?: (e: React.DragEvent<HTMLDivElement>) => void;
  onDragEnd?: (e: React.DragEvent<HTMLDivElement>) => void;
  /** Extra controls (e.g. move Select) rendered below the meta row. */
  footer?: React.ReactNode;
}

export function DealBoardCard({
  deal,
  consultantName,
  draggable = false,
  canMove = false,
  className,
  onDragStart,
  onDragEnd,
  footer,
}: DealBoardCardProps) {
  return (
    <div
      draggable={draggable && canMove}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "min-w-0 rounded-xl bg-card p-2.5 ring-1 ring-foreground/10 transition-shadow sm:p-3",
        draggable && canMove && "md:cursor-grab md:active:cursor-grabbing",
        className,
      )}
    >
      <div className="flex items-start gap-2">
        {draggable && canMove ? (
          <GripVerticalIcon
            className="mt-0.5 hidden size-4 shrink-0 text-muted-foreground/70 md:block"
            aria-hidden
          />
        ) : null}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <Link
              href={`/deals/${deal.id}`}
              className="min-w-0 text-sm font-medium hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-muted-foreground">{deal.code}</span>
              <span className="mx-1 text-muted-foreground/40">·</span>
              <span className="break-words">{deal.title || "بدون عنوان"}</span>
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className="text-[10px]">
              {DEAL_TYPE_LABELS[deal.type]}
            </Badge>
            <StatusBadge
              status={deal.status}
              label={DEAL_STATUS_LABELS[deal.status]}
              colorClassName={DEAL_STATUS_COLORS[deal.status]}
            />
          </div>
          <p className="text-sm font-medium break-words tabular-nums">
            {deal.displayAmount != null
              ? formatCurrency(deal.displayAmount)
              : "مبلغ نامشخص"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            {[deal.demandPartyName, deal.supplyPartyName]
              .filter(Boolean)
              .join(" / ") || "طرفین نامشخص"}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            مشاور: {consultantName ?? "—"}
          </p>
          {footer}
        </div>
      </div>
    </div>
  );
}
