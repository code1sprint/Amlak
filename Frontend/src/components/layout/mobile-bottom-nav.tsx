"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { PermissionAction, PermissionModule } from "@/constants";
import { usePermissionStore } from "@/store/permission-store";
import { useUIStore } from "@/store/ui-store";
import { useChatStore } from "@/store/chat-store";
import { resolveNavIcon } from "@/components/layout/nav-icons";
import {
  resolveMobileNavSlots,
  resolveQuickCreateActions,
  shouldShowMobileBottomNav,
  type MobileNavSlot,
} from "@/lib/mobile-nav-state";
import { QuickCreateSheet } from "@/components/layout/quick-create-sheet";

function BottomNavItem({
  slot,
  active,
}: {
  slot: MobileNavSlot;
  active: boolean;
}) {
  return (
    <Link
      href={slot.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors",
        active
          ? "text-primary font-semibold"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-7 w-11 items-center justify-center rounded-full transition-colors",
          active && "bg-primary/12 text-primary",
        )}
      >
        {React.createElement(resolveNavIcon(slot.icon), {
          className: "size-[19px]",
        })}
      </span>
      <span className="max-w-full truncate">{slot.label}</span>
    </Link>
  );
}

/**
 * Thumb-friendly mobile bottom navigation bar (`< lg`) with a centered
 * quick-create `+` trigger for Property, Customer, Lead, and Follow-Up.
 */
export function MobileBottomNav() {
  const pathname = usePathname() ?? "";
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  usePermissionStore((s) => s.activeRole);
  usePermissionStore((s) => s.permissions);
  const assistantOpen = useUIStore((s) => s.assistantOpen);
  const chatDrawerOpen = useChatStore((s) => s.isChatDrawerOpen);

  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);
  const [hasOpenModal, setHasOpenModal] = React.useState(false);

  React.useEffect(() => {
    const checkModal = () => {
      const activeModal = Boolean(
        document.querySelector(
          '[data-slot="drawer-portal"], [data-slot="dialog-portal"], [data-slot="sheet-portal"], [data-slot="drawer-popup"], [data-slot="dialog-popup"]',
        ) ||
          document.documentElement.hasAttribute("data-base-ui-scroll-locked"),
      );
      setHasOpenModal(activeModal);
    };

    checkModal();
    const observer = new MutationObserver(checkModal);
    observer.observe(document.body, { childList: true, subtree: true });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-base-ui-scroll-locked"],
    });
    return () => observer.disconnect();
  }, []);

  const { beforeFab, afterFab } = resolveMobileNavSlots((mod: PermissionModule) =>
    hasPermission(mod, PermissionAction.VIEW),
  );

  const canQuickCreate =
    resolveQuickCreateActions((mod: PermissionModule) =>
      hasPermission(mod, PermissionAction.CREATE),
    ).length > 0;

  const visible =
    !quickCreateOpen &&
    shouldShowMobileBottomNav({
      pathname,
      hasOpenModal,
      assistantOpen,
      chatDrawerOpen,
    });

  const isSlotActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {visible ? (
        <nav
          aria-label="ناوبری سریع موبایل"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 px-2 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          <div className="mx-auto flex max-w-lg items-center justify-around gap-1">
            {beforeFab.map((slot) => (
              <BottomNavItem
                key={slot.id}
                slot={slot}
                active={isSlotActive(slot.href)}
              />
            ))}

            {canQuickCreate ? (
              <button
                type="button"
                onClick={() => setQuickCreateOpen(true)}
                aria-label="ثبت سریع"
                className="flex size-12 shrink-0 -translate-y-1.5 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/25 transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <PlusIcon className="size-6 stroke-[2.4]" />
              </button>
            ) : null}

            {afterFab.map((slot) => (
              <BottomNavItem
                key={slot.id}
                slot={slot}
                active={isSlotActive(slot.href)}
              />
            ))}
          </div>
        </nav>
      ) : null}

      {canQuickCreate ? (
        <QuickCreateSheet
          open={quickCreateOpen}
          onOpenChange={setQuickCreateOpen}
        />
      ) : null}
    </>
  );
}
