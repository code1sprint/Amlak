"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type Header,
  type OnChangeFn,
  type PaginationState,
   type Row,
   type SortingState,
} from "@tanstack/react-table";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronsUpDownIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState, type EmptyStateProps } from "@/components/shared/empty-state";
import { TableSkeleton } from "@/components/shared/loading-skeleton";
import {
  DataTablePagination,
  type DataTablePaginationProps,
} from "@/components/shared/data-table-pagination";

export interface DataTablePaginationConfig {
  pageIndex: number;
  pageSize: number;
  total: number;
  pageCount: number;
}

export interface DataTableProps<TData, TValue = unknown> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  /** Show skeleton rows while loading. */
  loading?: boolean;
  /** Controlled sorting state. */
  sorting?: SortingState;
  onSortingChange?: OnChangeFn<SortingState>;
  /** Controlled pagination config. */
  pagination?: DataTablePaginationConfig;
  onPaginationChange?: (pageIndex: number, pageSize: number) => void;
  /** Optional toolbar rendered above the table (search, filters). */
  toolbar?: React.ReactNode;
  /** Customize the empty state. */
  emptyStateProps?: Omit<EmptyStateProps, "className">;
  /** Number of skeleton rows shown while loading. */
  skeletonRows?: number;
  /** Called when a row is clicked. */
  onRowClick?: (row: TData) => void;
  /** Optional mobile card renderer (`< md`). Desktop keeps the HTML table. */
  renderMobileCard?: (row: TData) => React.ReactNode;
  className?: string;
}

/**
 * Generic, fully-typed data table built on `@tanstack/react-table`.
 *
 * Features:
 *  - Sortable column headers with directional indicators
 *  - Loading skeleton rows
 *  - Empty state
 *  - Optional built-in pagination footer
 *
 * @typeParam TData  Row shape
 * @typeParam TValue  Column accessor value type
 */
export function DataTable<TData, TValue = unknown>({
  columns,
  data,
  loading = false,
  sorting,
  onSortingChange,
  pagination,
  onPaginationChange,
  toolbar,
  emptyStateProps,
  skeletonRows = 5,
  onRowClick,
  renderMobileCard,
  className,
}: DataTableProps<TData, TValue>) {
  const table = useReactTable<TData>({
    data,
    columns,
    state: {
      sorting,
      pagination: pagination
        ? { pageIndex: pagination.pageIndex, pageSize: pagination.pageSize }
        : undefined,
    },
    onSortingChange,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: pagination ? getPaginationRowModel() : undefined,
    // Keep table-managed pagination when no external control is supplied.
    manualPagination: Boolean(pagination),
    manualSorting: Boolean(onSortingChange),
    enableSortingRemoval: true,
  });

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-xl bg-card ring-1 ring-foreground/10",
        className,
      )}
    >
      {toolbar ? <div className="border-b border-border/60 p-3">{toolbar}</div> : null}

      {renderMobileCard ? (
        <div className="divide-y divide-border/60 md:hidden">
          {loading ? (
            <div className="space-y-3 p-3.5">
              {Array.from({ length: skeletonRows }).map((_, idx) => (
                <div
                  key={`mobile-skeleton-${idx}`}
                  className="space-y-2 rounded-lg border border-border/50 p-3"
                >
                  <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                  <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
                  <div className="h-8 w-full animate-pulse rounded bg-muted" />
                </div>
              ))}
            </div>
          ) : table.getRowModel().rows.length ? (
            table.getRowModel().rows.map((row) => (
              <div
                key={row.id}
                onClick={() => onRowClick?.(row.original)}
                className={cn(
                  "p-3.5 transition-colors",
                  onRowClick && "cursor-pointer active:bg-muted/50",
                )}
              >
                {renderMobileCard(row.original)}
              </div>
            ))
          ) : (
            <EmptyState
              title="نتیجه‌ای یافت نشد"
              description="جستجو یا فیلترها را تغییر دهید تا مورد موردنظر را پیدا کنید."
              {...emptyStateProps}
            />
          )}
        </div>
      ) : null}

      <div className={cn(renderMobileCard && "hidden md:block")}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const size = header.getSize();
                  // Apply a sizing hint only when the column declares a non-default
                  // size, so header and body cells share the exact same geometry.
                  const sizeStyle =
                    size !== 150 ? { width: size, minWidth: size } : undefined;
                  return (
                    <TableHead
                      key={header.id}
                      className="h-10 text-xs font-medium uppercase tracking-wide"
                      style={sizeStyle}
                    >
                      {header.isPlaceholder ? null : (
                        <SortableHeader header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {loading ? (
              <DataTableSkeletonRow colSpan={columns.length} rows={skeletonRows} />
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? "selected" : undefined}
                  onClick={() => onRowClick?.(row.original)}
                  className={cn(onRowClick && "cursor-pointer")}
                >
                  {row.getVisibleCells().map((cell) => {
                    const size = cell.column.getSize();
                    const sizeStyle =
                      size !== 150 ? { width: size, minWidth: size } : undefined;
                    return (
                      <TableCell key={cell.id} style={sizeStyle}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            ) : (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={columns.length} className="p-0">
                  <EmptyState
                    title="نتیجه‌ای یافت نشد"
                    description="جستجو یا فیلترها را تغییر دهید تا مورد موردنظر را پیدا کنید."
                    {...emptyStateProps}
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {pagination && onPaginationChange ? (
        <DataTablePagination
          pageIndex={pagination.pageIndex}
          pageSize={pagination.pageSize}
          total={pagination.total}
          pageCount={pagination.pageCount}
          onPageChange={(pageIndex) => onPaginationChange(pageIndex, pagination.pageSize)}
          onPageSizeChange={(pageSize) => onPaginationChange(0, pageSize)}
        />
      ) : null}
    </div>
  );
}

function SortableHeader<TData>({ header }: { header: Header<TData, unknown> }) {
  const canSort = header.column.getCanSort();
  if (!canSort) {
    return <>{flexRender(header.column.columnDef.header, header.getContext())}</>;
  }
  const sorted = header.column.getIsSorted();
  const Icon = sorted === "asc" ? ArrowUpIcon : sorted === "desc" ? ArrowDownIcon : ChevronsUpDownIcon;

  return (
    <button
      type="button"
      onClick={header.column.getToggleSortingHandler()}
      className="-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 text-xs font-medium uppercase tracking-wide transition-colors hover:text-foreground"
    >
      {flexRender(header.column.columnDef.header, header.getContext())}
      <Icon className="size-3.5 opacity-70" />
    </button>
  );
}

function DataTableSkeletonRow({ colSpan, rows }: { colSpan: number; rows: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, r) => (
        <TableRow key={`skeleton-${r}`} className="hover:bg-transparent">
          {Array.from({ length: colSpan }).map((_, c) => (
            <TableCell key={c}>
              <div className="h-4 w-full max-w-[80%] animate-pulse rounded bg-muted" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export type { ColumnDef, Header, Row };
export { TableSkeleton };
export type { DataTablePaginationProps };
