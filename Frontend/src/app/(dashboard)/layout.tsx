import type { Metadata } from "next";

import { Providers } from "@/components/providers";
import { AppShell } from "@/components/layout/app-shell";
import { AuthGuard } from "@/components/auth/auth-guard";
import { InstallPrompt } from "@/components/pwa/install-prompt";

import { fetchAgencyForMetadata } from "@/lib/agency-icons";
import { DEFAULT_AGENCY } from "@/lib/default-agency";

export async function generateMetadata(): Promise<Metadata> {
  const agency = await fetchAgencyForMetadata();
  const name = agency.name || DEFAULT_AGENCY.name;
  return {
    title: {
      default: `${name} CRM`,
      template: `%s · ${name}`,
    },
    description: `سیستم مدیریت ${name} — مشتریان، املاک و فعالیت‌ها.`,
    robots: { index: false, follow: false },
  };
}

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
        <AppShell>
          {children}
          <InstallPrompt />
        </AppShell>
      </AuthGuard>
    </Providers>
  );
}
