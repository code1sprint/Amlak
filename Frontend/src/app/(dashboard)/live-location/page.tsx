"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

import { LiveLocationDashboard } from "@/modules/live-location/live-location-dashboard";
import { useUserStore } from "@/store/user-store";
import { UserRole } from "@/types";
import { LoadingScreen } from "@/components/auth/loading-screen";

/**
 * Live location management page — SUPER_ADMIN only.
 * Route access is also gated via NAV_ITEMS roles + PermissionGuard.
 */
export default function LiveLocationPage() {
  const router = useRouter();
  const currentUser = useUserStore((s) => s.currentUser);
  const allowed = currentUser?.role === UserRole.SUPER_ADMIN;

  React.useEffect(() => {
    if (currentUser && !allowed) {
      router.replace("/dashboard");
    }
  }, [currentUser, allowed, router]);

  if (!currentUser) {
    return <LoadingScreen label="در حال بارگذاری…" />;
  }

  if (!allowed) {
    return <LoadingScreen label="در حال انتقال به داشبورد…" />;
  }

  return <LiveLocationDashboard />;
}
