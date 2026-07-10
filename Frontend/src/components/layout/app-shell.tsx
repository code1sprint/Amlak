"use client";

import * as React from "react";

import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";

/**
 * Client application shell for authenticated users.
 *
 * It composes the Sidebar + TopNav + scrollable main content area and keeps
 * the permission store's active role in sync with the authenticated user.
 *
 * NOTE: Authentication itself is handled by `AuthGuard` (rendered above this
 * shell in the dashboard layout), so we can safely assume `currentUser` is
 * populated whenever this component renders.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const currentUser = useUserStore((s) => s.currentUser);
  const setRole = usePermissionStore((s) => s.setRole);
  const fetchPermissions = usePermissionStore((s) => s.fetchPermissions);

  // Keep the permission store's active role in sync with the current user.
  React.useEffect(() => {
    if (currentUser) {
      setRole(currentUser.role);
      void fetchPermissions();
    }
  }, [currentUser, setRole, fetchPermissions]);

  return (
    <div className="flex min-h-screen w-full bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav />
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
