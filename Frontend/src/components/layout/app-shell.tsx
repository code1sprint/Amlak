"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import dynamic from "next/dynamic";

import { assistantDrawerWidthCss } from "@/components/assistant/assistant-drawer";
import { FloatingActionHub } from "@/components/layout/floating-action-hub";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { needsMobileBottomNavPadding } from "@/lib/mobile-nav-state";
import { useChatSocket } from "@/hooks/use-chat-socket";
import { useChatStore } from "@/store/chat-store";

const AssistantDrawer = dynamic(
  () => import("@/components/assistant/assistant-drawer").then((m) => m.AssistantDrawer),
  { ssr: false },
);
const ChatDrawer = dynamic(
  () => import("@/components/chat/chat-drawer").then((m) => m.ChatDrawer),
  { ssr: false },
);
const ShortcutsModal = dynamic(
  () => import("@/components/layout/shortcuts-modal").then((m) => m.ShortcutsModal),
  { ssr: false },
);
import { Sidebar } from "@/components/layout/sidebar";
import { TopNav } from "@/components/layout/top-nav";
import { NavigationProgress } from "@/components/layout/navigation-progress";
import { PermissionGuard } from "@/components/auth/permission-guard";
import { PermissionAction, PermissionModule } from "@/constants";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  CHRISTMAS_NAVY_PRIMARY,
  useUIStore,
  resolveEffectiveFestiveMode,
} from "@/store/ui-store";
import { useAgency } from "@/components/agency-provider";
import { applyAgencyBrandTokens } from "@/lib/brand-color";
import { DEFAULT_AGENCY } from "@/lib/default-agency";
import { useIsMobile } from "@/hooks/use-mobile";
import { useMounted } from "@/hooks/use-mounted";
import { ChristmasSnow } from "@/components/layout/christmas-snow";
import { ChristmasBottomSnow } from "@/components/layout/christmas-decor";
import { getOrPreloadChristmasAudio } from "@/components/layout/christmas-music-toggle";
import { useLiveLocationTracker } from "@/hooks/use-live-location-tracker";
import { useKeyboardShortcuts } from "@/hooks/use-keyboard-shortcuts";
import {
  apiRequest,
  SESSION_EXPIRED_EVENT,
} from "@/services/http-client";
import { navigateToLogin } from "@/lib/crm-url";
import { cn } from "@/lib/utils";

/** Runs geolocation + WS for authenticated users when live location is enabled. */
function LiveLocationTrackerHost() {
  useLiveLocationTracker();
  return null;
}

function LiveChatSocketInner() {
  useChatSocket();
  return null;
}

/** Runs real-time chat WS and unread updates for authenticated users with chat view permission. */
function LiveChatSocketHost() {
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canAccessChat = hasPermission(PermissionModule.CHAT, PermissionAction.VIEW);
  if (!canAccessChat) return null;
  return <LiveChatSocketInner />;
}

const SESSION_PROBE_MS = 20_000;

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
  const router = useRouter();
  const pathname = usePathname();
  const mainRef = React.useRef<HTMLElement | null>(null);
  const isChatPage = pathname === "/chat" || pathname?.startsWith("/chat/");
  const isAssistantPage = pathname === "/assistant" || pathname?.startsWith("/assistant/");
  const isFullBleedPage = isChatPage || isAssistantPage;
  const currentUser = useUserStore((s) => s.currentUser);
  const setRole = usePermissionStore((s) => s.setRole);
  const fetchMyPermissions = usePermissionStore((s) => s.fetchMyPermissions);
  const resetPermissions = usePermissionStore((s) => s.reset);
  const assistantOpen = useUIStore((s) => s.assistantOpen);
  const assistantDrawerWidth = useUIStore((s) => s.assistantDrawerWidth);
  const assistantResizing = useUIStore((s) => s.assistantResizing);
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const christmasMusic = useUIStore((s) => s.christmasMusic);
  const setPanelShellMounted = useUIStore((s) => s.setPanelShellMounted);
  const { agency } = useAgency();
  const mounted = useMounted();
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);
  const isChatDrawerOpen = useChatStore((s) => s.isChatDrawerOpen);
  const chatDrawerWidth = useChatStore((s) => s.chatDrawerWidth);
  const isMobile = useIsMobile();
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canAccessChat = hasPermission(PermissionModule.CHAT, PermissionAction.VIEW);
  const anyDrawerOpen = (assistantOpen || (canAccessChat && isChatDrawerOpen)) && !isMobile;
  const activeDrawerWidth = assistantOpen
    ? assistantDrawerWidth
    : canAccessChat && isChatDrawerOpen
      ? chatDrawerWidth
      : 0;

  // Enable global keyboard shortcuts across the CRM shell
  useKeyboardShortcuts();

  // Track panel shell mount so Christmas mode forces dark + navy only inside the panel.
  React.useEffect(() => {
    setPanelShellMounted(true);
    return () => {
      setPanelShellMounted(false);
    };
  }, [setPanelShellMounted]);

  // Preload Christmas audio as soon as AppShell mounts so playback starts without delay.
  React.useEffect(() => {
    if (mounted && isFestive && christmasMusic) {
      getOrPreloadChristmasAudio();
    }
  }, [mounted, isFestive, christmasMusic]);

  // Enforce Classic Navy palette while Christmas mode is active in the panel,
  // and restore the agency's configured palette when disabled or leaving the panel.
  React.useEffect(() => {
    if (!mounted) return;
    if (isFestive) {
      applyAgencyBrandTokens(CHRISTMAS_NAVY_PRIMARY, DEFAULT_AGENCY.primaryColor);
    } else {
      applyAgencyBrandTokens(agency.primaryColor, DEFAULT_AGENCY.primaryColor);
    }
  }, [mounted, isFestive, agency.primaryColor]);

  React.useEffect(() => {
    return () => {
      applyAgencyBrandTokens(agency.primaryColor, DEFAULT_AGENCY.primaryColor);
    };
  }, [agency.primaryColor]);

  // Reset scroll to top on every route change (both window and main scroll container)
  React.useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname]);

  // Keep the permission store's active role in sync with the current user.
  React.useEffect(() => {
    if (currentUser) {
      setRole(currentUser.role);
      void fetchMyPermissions();
    }
  }, [currentUser, setRole, fetchMyPermissions]);

  // When another device revokes this session, kick the user to login.
  React.useEffect(() => {
    let handling = false;

    async function onExpired() {
      if (handling) return;
      handling = true;
      try {
        resetPermissions();
        useUserStore.setState({
          currentUser: null,
          isAuthenticated: false,
        });
        const { clearSession } = await import("@/services/auth-service");
        clearSession();
        toast.error("نشست شما باطل شد؛ دوباره وارد شوید");
        navigateToLogin(router);
      } finally {
        handling = false;
      }
    }

    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [router, resetPermissions]);

  // Periodic probe so idle tabs notice revocation without waiting for user action.
  React.useEffect(() => {
    if (!currentUser) return;

    let cancelled = false;
    const probe = () => {
      if (cancelled || document.visibilityState === "hidden") return;
      void apiRequest("/api/v1/permissions/me").catch(() => {
        /* 401 path emits SESSION_EXPIRED_EVENT via http-client */
      });
    };

    const id = window.setInterval(probe, SESSION_PROBE_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") probe();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [currentUser]);

  return (
    <div
      data-festive={isFestive ? "christmas" : undefined}
      className={cn(
        "relative flex min-h-[100dvh] w-full bg-background pb-[env(safe-area-inset-bottom)]",
        isFullBleedPage && "h-dvh max-h-dvh overflow-hidden pb-0",
        // Desktop floating shell: canvas padding + fixed viewport height
        "lg:h-dvh lg:gap-[var(--shell-gap)] lg:overflow-hidden lg:p-[var(--shell-gap)] lg:pb-[var(--shell-gap)]",
      )}
    >
      {isFestive ? <ChristmasSnow /> : null}
      <NavigationProgress />
      <Sidebar />
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col",
          isFullBleedPage && "h-full max-h-full min-h-0 overflow-hidden",
          "lg:min-h-0 lg:gap-[var(--shell-gap)]",
          !assistantResizing &&
            "transition-[margin] duration-450 ease-[cubic-bezier(0.22,1,0.36,1)]",
          // RTL: drawer sits on physical left → margin-inline-end.
          // Include shell-gap so the floating drawer and main column stay separated.
          anyDrawerOpen &&
            "me-[calc(var(--active-drawer-width)+var(--shell-gap))]",
        )}
        style={
          {
            "--active-drawer-width": `${activeDrawerWidth}px`,
            "--assistant-drawer-width": assistantDrawerWidthCss(assistantDrawerWidth),
          } as React.CSSProperties
        }
      >
        <TopNav />
        {currentUser ? <LiveLocationTrackerHost /> : null}
        {currentUser ? <LiveChatSocketHost /> : null}
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col lg:overflow-hidden lg:rounded-[var(--shell-radius)]">
          <main
            ref={mainRef}
            className={cn(
              "min-w-0 flex-1 overflow-x-clip lg:overflow-y-auto lg:overflow-x-hidden",
              isFullBleedPage && "flex flex-col overflow-hidden h-full min-h-0",
              "lg:rounded-[var(--shell-radius)] lg:border lg:border-border lg:bg-card",
              isFestive && "festive-shell-panel",
            )}
          >
            <div
              className={cn(
                "mx-auto w-full min-w-0 max-w-7xl",
                isFullBleedPage
                  ? "flex-1 flex flex-col p-0 md:p-6 lg:p-8 space-y-0 h-full min-h-0"
                  : cn(
                      "space-y-6 p-4 md:p-6 lg:p-8",
                      currentUser &&
                        needsMobileBottomNavPadding(pathname ?? "") &&
                        "pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-8",
                    ),
              )}
            >
              <PermissionGuard>{children}</PermissionGuard>
            </div>
          </main>
          {isFestive ? (
            <ChristmasBottomSnow showCottage={!isFullBleedPage} />
          ) : null}
        </div>
      </div>
      <AssistantDrawer />
      {canAccessChat ? <ChatDrawer /> : null}
      {currentUser ? <FloatingActionHub /> : null}
      {currentUser ? <MobileBottomNav /> : null}
      <ShortcutsModal />
    </div>
  );
}
