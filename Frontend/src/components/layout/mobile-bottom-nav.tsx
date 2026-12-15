"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { PlusIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { PermissionAction, PermissionModule } from "@/constants";
import { usePermissionStore } from "@/store/permission-store";
import { useUIStore, resolveEffectiveFestiveMode } from "@/store/ui-store";
import { useMounted } from "@/hooks/use-mounted";
import {
  ChristmasLogoAccent,
  ChristmasMobileNavSnow,
} from "@/components/layout/christmas-decor";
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

  const [quickCreateOpen, setQuickCreateOpen] = React.useState(false);
  const mounted = useMounted();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);

  const { beforeFab, afterFab } = resolveMobileNavSlots((mod: PermissionModule) =>
    hasPermission(mod, PermissionAction.VIEW),
  );

  const canQuickCreate =
    resolveQuickCreateActions((mod: PermissionModule) =>
      hasPermission(mod, PermissionAction.CREATE),
    ).length > 0;

  const visible = shouldShowMobileBottomNav({ pathname });

  const isSlotActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {visible ? (
        <nav
          aria-label="ناوبری سریع موبایل"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border/70 bg-background/95 px-2 pt-1 pb-[max(0.35rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
        >
          {isFestive ? <ChristmasMobileNavSnow /> : null}
          <div className="relative z-10 mx-auto flex max-w-lg items-center justify-around gap-1">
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
                aria-expanded={quickCreateOpen}
                aria-haspopup="dialog"
                className={cn(
                  "group relative flex size-[52px] shrink-0 -translate-y-3 items-center justify-center rounded-[18px]",
                  "bg-[linear-gradient(135deg,var(--brand-secondary)_0%,var(--brand-primary)_55%,var(--brand-primary-hover)_100%)] text-[var(--brand-primary-foreground)]",
                  "border border-white/25 ring-[5px] ring-background",
                  isFestive && "border-[var(--festive-gold)]/55",
                  "shadow-[0_10px_24px_-6px_color-mix(in_oklab,var(--brand-primary)_65%,transparent),inset_0_1px_1px_rgba(255,255,255,0.35)]",
                  "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  "hover:brightness-110 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                {isFestive ? <ChristmasLogoAccent /> : null}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-1 -z-10 rounded-[22px] bg-[radial-gradient(circle,color-mix(in_oklab,var(--brand-secondary)_45%,transparent)_0%,transparent_70%)] opacity-80 blur-sm transition-opacity duration-300 group-hover:opacity-100"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[2px] rounded-[15px] border border-white/15"
                />
                <PlusIcon
                  className={cn(
                    "size-6 stroke-[2.5] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    quickCreateOpen ? "rotate-45 scale-95" : "group-active:rotate-90",
                  )}
                />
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
