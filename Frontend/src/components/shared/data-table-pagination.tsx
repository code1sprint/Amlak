"use client";

import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toPersianDigits } from "@/lib/jalali";

export interface DataTablePaginationProps {
  /** Zero-based or one-based — keep consistent with your table state. */
  pageIndex: number;
  pageSize: number;
  total: number;
  pageCount: number;
  onPageChange: (pageIndex: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

/**
 * Footer pagination control for `DataTable`.
 *
 * Shows the result range, page-size selector, and first/prev/next/last
 * navigation buttons.
 */
export function DataTablePagination({
  pageIndex,
  pageSize,
  total,
  pageCount,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 20, 30, 50],
  className,
}: DataTablePaginationProps) {
  const canPrev = pageIndex > 0;
  const canNext = pageIndex < pageCount - 1;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min((pageIndex + 1) * pageSize, total);

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-between gap-3 border-t border-border/60 px-4 py-3 sm:flex-row",
        className,
      )}
    >
      <p className="text-xs text-muted-foreground">
        نمایش <span className="font-medium text-foreground">{toPersianDigits(from)}</span> تا{" "}
        <span className="font-medium text-foreground">{toPersianDigits(to)}</span> از{" "}
        <span className="font-medium text-foreground">{toPersianDigits(total)}</span>
      </p>

      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
        <div className="flex items-center gap-2">
          <span className="hidden text-xs text-muted-foreground sm:inline">ردیف</span>
          <Select
            value={String(pageSize)}
            onValueChange={(v) => onPageSizeChange(Number(v))}
            items={pageSizeOptions.map((opt) => ({
              value: String(opt),
              label: toPersianDigits(opt),
            }))}
          >
            <SelectTrigger size="sm" className="w-[76px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {pageSizeOptions.map((opt) => (
                <SelectItem key={opt} value={String(opt)}>
                  {toPersianDigits(opt)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-1.5">
          <p className="text-xs text-muted-foreground">
            صفحه {toPersianDigits(pageIndex + 1)} از {toPersianDigits(Math.max(pageCount, 1))}
          </p>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canPrev}
              onClick={() => onPageChange(0)}
              aria-label="اولین صفحه"
            >
              <ChevronsLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canPrev}
              onClick={() => onPageChange(pageIndex - 1)}
              aria-label="صفحه قبل"
            >
              <ChevronLeftIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canNext}
              onClick={() => onPageChange(pageIndex + 1)}
              aria-label="صفحه بعد"
            >
              <ChevronRightIcon className="rtl:rotate-180" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              disabled={!canNext}
              onClick={() => onPageChange(pageCount - 1)}
              aria-label="آخرین صفحه"
            >
              <ChevronsRightIcon className="rtl:rotate-180" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
