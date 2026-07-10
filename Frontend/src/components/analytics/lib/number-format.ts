/**
 * AMLAK CRM — Number Formatting (canonical entry)
 * ------------------------------------------------
 * Re-exports the Persian-locale number/currency/percent/compact formatters
 * from `chart-format.ts`. Import from here for new code so the analytics
 * layer has a single, documented formatting surface.
 */
export {
  formatNumber,
  formatCompact,
  formatPercent,
  formatCurrency,
} from "@/components/analytics/lib/chart-format";
