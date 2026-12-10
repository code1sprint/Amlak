import type { WorkbenchColumnKey, WorkbenchColumns } from "./date-utils";

export type MobileWorkbenchBucket = "all" | "overdue" | "today" | "tomorrow";

const ALL_COLUMN_KEYS: readonly WorkbenchColumnKey[] = [
  "overdue",
  "today",
  "tomorrow",
];

/** Pick the highest-urgency non-empty bucket for mobile initial view. */
export function defaultMobileWorkbenchBucket(
  columns: Pick<WorkbenchColumns, "overdue" | "today" | "tomorrow">,
): MobileWorkbenchBucket {
  if (columns.overdue.length > 0) return "overdue";
  if (columns.today.length > 0) return "today";
  return "all";
}

/** Return the workbench column keys visible on `< lg` for the chosen bucket. */
export function visibleWorkbenchColumns(
  _columns: WorkbenchColumns,
  bucket: MobileWorkbenchBucket,
): WorkbenchColumnKey[] {
  if (bucket === "all") return [...ALL_COLUMN_KEYS];
  return [bucket];
}
