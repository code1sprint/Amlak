/**
 * Barrel export for shared/reusable UI components.
 * Import from `@/components/shared` for a clean, discoverable API.
 */

export { PageHeader, type Breadcrumb, type PageHeaderProps } from "./page-header";
export { SearchBar, type SearchBarProps } from "./search-bar";
export {
  DataTable,
  type DataTableProps,
  type DataTablePaginationConfig,
} from "./data-table";
export { DataTablePagination, type DataTablePaginationProps } from "./data-table-pagination";
export { MetricCard, type MetricCardProps, type MetricColor } from "./metric-card";
export { StatusBadge, type StatusBadgeProps } from "./status-badge";
export { SectionCard, type SectionCardProps } from "./section-card";
export { EmptyState, type EmptyStateProps } from "./empty-state";
export {
  CardSkeleton,
  ListSkeleton,
  PageLoadingSkeleton,
  Skeleton,
  TableSkeleton,
} from "./loading-skeleton";
export { ConfirmDialog, type ConfirmDialogProps } from "./confirm-dialog";
export {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "./responsive-dialog";

