"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { PermissionAction } from "@/constants";
import { resolveRouteAccess } from "@/lib/route-access";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { LoadingScreen } from "@/components/auth/loading-screen";

/**
 * Blocks rendering of unauthorized dashboard routes and redirects to
 * `/dashboard` so the forbidden page is never shown.
 */
export function PermissionGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const currentUser = useUserStore((s) => s.currentUser);
  const ready = usePermissionStore((s) => s.ready);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);

  const allowed = React.useMemo(() => {
    if (!currentUser || !ready) return null;

    const rule = resolveRouteAccess(pathname);
    if (!rule || rule.alwaysAllow) return true;

    if (rule.roles?.length && !rule.roles.includes(currentUser.role)) {
      return false;
    }

    return hasPermission(rule.module, PermissionAction.VIEW);
  }, [
    currentUser,
    ready,
    pathname,
    hasPermission,
    permissions,
    activeRole,
  ]);

  React.useEffect(() => {
    if (!ready) return;
    if (allowed === false && pathname !== "/dashboard") {
      router.replace("/dashboard");
    }
  }, [allowed, ready, pathname, router]);

  if (!ready || allowed === null) {
    return <LoadingScreen label="در حال بررسی دسترسی…" />;
  }

  if (allowed === false) {
    return <LoadingScreen label="در حال انتقال به داشبورد…" />;
  }

  return <>{children}</>;
}
