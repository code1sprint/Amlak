import { PageLoadingSkeleton } from "@/components/shared";

/**
 * Instant fallback while a dashboard page segment loads in production.
 * Without this, Next.js keeps the previous page frozen until the destination
 * RSC/JS chunk is ready — which feels like a delayed navigation.
 */
export default function DashboardLoading() {
  return <PageLoadingSkeleton />;
}
