import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { AppShell } from "@/components/layout/app-shell";
import { AuthGuard } from "@/components/auth/auth-guard";

export const metadata: Metadata = {
  title: {
    default: "AMLAK CRM",
    template: "%s · AMLAK CRM",
  },
  description: "AMLAK Real Estate CRM — manage customers, properties and activities.",
};

/**
 * Dashboard route-group layout.
 *
 * Wraps every CRM page with the React Query providers, the authentication
 * guard (redirects unauthenticated visitors to /login) and the application
 * shell (collapsible sidebar + top navigation + scrollable content area).
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <AuthGuard>
        <AppShell>{children}</AppShell>
      </AuthGuard>
    </Providers>
  );
}
