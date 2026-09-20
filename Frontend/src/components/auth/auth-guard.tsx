"use client";

import * as React from "react";
import { useRouter, usePathname } from "next/navigation";

import { useUserStore } from "@/store/user-store";
import { LoadingScreen } from "@/components/auth/loading-screen";
import { navigateToLogin } from "@/lib/crm-url";

/**
 * Route guard for the protected `(dashboard)` route group.
 *
 * Behaviour:
 *  1. On mount it triggers `initSession()` to restore any persisted login.
 *  2. While the session is not yet resolved (`sessionReady === false`) a
 *     full-screen loader is shown to prevent a flash of the login redirect.
 *  3. Once resolved, if the user is NOT authenticated, they are redirected to
 *     CRM `/login` (with the original path preserved for post-login deep-linking).
 *  4. If authenticated, the children render normally.
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const initSession = useUserStore((s) => s.initSession);
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const sessionReady = useUserStore((s) => s.sessionReady);

  // Kick off the (idempotent) session restore on mount.
  React.useEffect(() => {
    void initSession();
  }, [initSession]);

  // Redirect to the login page when definitely unauthenticated.
  React.useEffect(() => {
    if (sessionReady && !isAuthenticated) {
      navigateToLogin(router, pathname || "/dashboard");
    }
  }, [sessionReady, isAuthenticated, pathname, router]);

  if (!sessionReady) {
    return <LoadingScreen label="در حال بارگذاری نشست…" />;
  }

  if (!isAuthenticated) {
    // Redirect effect above will fire; render nothing meanwhile.
    return <LoadingScreen label="در حال انتقال به ورود…" />;
  }

  return <>{children}</>;
}
