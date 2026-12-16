"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";

import { PermissionAction } from "@/constants";
import { resolveRouteAccess } from "@/lib/route-access";
import { usePermissionStore } from "@/store/permission-store";
import { useUserStore } from "@/store/user-store";
import { useLicenseStore } from "@/store/license-store";
import { hasLicenseFeature } from "@/lib/license-helpers";
import { LoadingScreen } from "@/components/auth/loading-screen";
import { FeatureGate } from "@/components/auth/feature-gate";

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
  const licenseStatus = useLicenseStore((s) => s.status);
  const licenseLoaded = useLicenseStore((s) => s.loaded);

  const rule = React.useMemo(() => resolveRouteAccess(pathname), [pathname]);

  const allowed = React.useMemo(() => {
    if (!currentUser || !ready) return null;

    if (!rule || rule.alwaysAllow) return true;

    if (rule.roles?.length && !rule.roles.includes(currentUser.role)) {
      return false;
    }

    return hasPermission(rule.module, PermissionAction.VIEW);
  }, [
    currentUser,
    ready,
    rule,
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

  if (
    licenseLoaded &&
    rule?.featureFlag &&
    !hasLicenseFeature(licenseStatus, rule.featureFlag)
  ) {
    return (
      <FeatureGate
        feature={rule.featureFlag}
        title={`دسترسی به «${rule.label}» نیازمند ارتقای پلن است`}
      >
        {children}
      </FeatureGate>
    );
  }

  return <>{children}</>;
}
