"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeftIcon, LogOutIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { NAV_ITEMS, PermissionAction, USER_ROLE_LABELS } from "@/constants";
import { useUIStore } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { resolveNavIcon } from "@/components/layout/nav-icons";
import { BrandLogo } from "@/components/brand/brand-logo";
import { useAgency } from "@/components/agency-provider";
import { ConfirmDialog } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { resolveMediaUrl } from "@/utils/media";
import { navigateToLogin } from "@/lib/crm-url";

/** Shared brand/logo block rendered at the top of the sidebar. */
function Brand({ collapsed }: { collapsed: boolean }) {
  const { agency } = useAgency();
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-sidebar-accent"
    >
      <BrandLogo size={collapsed ? 36 : 36} />
      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap font-heading text-base font-bold tracking-tight text-sidebar-foreground"
          >
            {agency.name}{" "}
            <span className="font-light text-muted-foreground">CRM</span>
          </motion.span>
        ) : null}
      </AnimatePresence>
    </Link>
  );
}

interface NavLinkProps {
  href: string;
  label: string;
  iconName: string;
  active: boolean;
  collapsed: boolean;
  onClick?: () => void;
}

function NavLinkBody({
  label,
  iconName,
  active,
  collapsed,
}: {
  label: string;
  iconName: string;
  active: boolean;
  collapsed: boolean;
}) {
  const Icon = resolveNavIcon(iconName);
  const { pending } = useLinkStatus();

  return (
    <>
      {active ? (
        <motion.span
          layoutId="sidebar-active"
          className="absolute inset-0 -z-10 rounded-lg bg-sidebar-primary"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      ) : null}
      <Icon
        className={cn("size-[18px] shrink-0", pending && "animate-pulse")}
      />
      {!collapsed ? <span className="truncate">{label}</span> : null}
      <span
        aria-hidden
        className={cn(
          "ms-auto size-1.5 shrink-0 rounded-full bg-current transition-opacity",
          collapsed && "absolute end-1.5 top-1.5",
          pending ? "opacity-70" : "opacity-0",
        )}
      />
    </>
  );
}

function NavLink({
  href,
  label,
  iconName,
  active,
  collapsed,
  onClick,
}: NavLinkProps) {
  const content = (
    <Link
      href={href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors",
        active
          ? "bg-sidebar-primary text-sidebar-primary-foreground"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      <NavLinkBody
        label={label}
        iconName={iconName}
        active={active}
        collapsed={collapsed}
      />
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={content} />
        <TooltipContent side="right">{label}</TooltipContent>
      </Tooltip>
    );
  }
  return content;
}

/** The navigation list — shared between the desktop rail and mobile drawer. */
function NavList({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const activeRole = usePermissionStore((s) => s.activeRole);
  const permissions = usePermissionStore((s) => s.permissions);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const currentUser = useUserStore((s) => s.currentUser);

  const items = React.useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        // Self-service routes stay visible regardless of SETTINGS matrix.
        if (
          item.alwaysAllow ||
          item.href === "/dashboard" ||
          item.href === "/settings" ||
          item.href === "/trash"
        ) {
          return true;
        }
        if (!hasPermission(item.module, PermissionAction.VIEW)) return false;
        if (item.roles?.length) {
          if (!currentUser || !item.roles.includes(currentUser.role)) {
            return false;
          }
        }
        return true;
      }),
    [activeRole, permissions, hasPermission, currentUser],
  );

  // Longest matching href wins so nested paths do not also highlight a parent item.
  const activeHref = React.useMemo(() => {
    const matches = items
      .map((item) => item.href)
      .filter((href) => pathname === href || pathname.startsWith(`${href}/`));
    if (matches.length === 0) return null;
    return matches.reduce((best, href) =>
      href.length > best.length ? href : best,
    );
  }, [pathname, items]);

  if (items.length === 0) {
    return (
      <p className="px-2 py-4 text-xs text-muted-foreground">
        ماژول قابل دسترسی وجود ندارد.
      </p>
    );
  }

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3">
      {items.map((item) => {
        const active = item.href === activeHref;
        return (
          <NavLink
            key={item.href}
            href={item.href}
            label={item.label}
            iconName={item.icon}
            active={active}
            collapsed={collapsed}
            onClick={onNavigate}
          />
        );
      })}
    </nav>
  );
}

/** Mini user profile + logout in the sidebar footer. */
function UserFooter({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const router = useRouter();
  const currentUser = useUserStore((s) => s.currentUser);
  const logout = useUserStore((s) => s.logout);
  const loggingOut = useUserStore((s) => s.loggingOut);
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const name = currentUser?.name ?? "Guest";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const avatarUrl = resolveMediaUrl(currentUser?.avatar, currentUser?.updatedAt);

  async function handleLogout() {
    try {
      await logout();
      setConfirmOpen(false);
      onNavigate?.();
      toast.success("از حساب خود خارج شدید");
      navigateToLogin(router);
    } catch {
      toast.error("خروج ناموفق بود");
    }
  }

  const logoutButton = (
    <Button
      type="button"
      variant="ghost"
      size={collapsed ? "icon-sm" : "sm"}
      className={cn(
        "text-destructive hover:bg-destructive/10 hover:text-destructive",
        collapsed ? "size-8" : "w-full justify-start gap-2",
      )}
      disabled={loggingOut}
      onClick={() => setConfirmOpen(true)}
      aria-label="خروج از حساب"
    >
      <LogOutIcon className="size-4 shrink-0" />
      {!collapsed ? (
        <span>{loggingOut ? "در حال خروج…" : "خروج از حساب"}</span>
      ) : null}
    </Button>
  );

  return (
    <div className="space-y-1 border-t border-sidebar-border p-2">
      <Link
        href="/settings?tab=profile"
        onClick={onNavigate}
        className={cn(
          "flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-sidebar-accent",
          collapsed && "justify-center",
        )}
      >
        <Avatar size="sm">
          {avatarUrl ? (
            <AvatarImage src={avatarUrl} alt={name} />
          ) : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-sidebar-foreground">
              {name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {currentUser ? USER_ROLE_LABELS[currentUser.role] : "—"}
            </p>
          </div>
        ) : null}
      </Link>

      {collapsed ? (
        <Tooltip>
          <TooltipTrigger
            render={<div className="flex justify-center">{logoutButton}</div>}
          />
          <TooltipContent side="right">خروج از حساب</TooltipContent>
        </Tooltip>
      ) : (
        logoutButton
      )}

      <ConfirmDialog
        open={confirmOpen}
        onConfirm={() => void handleLogout()}
        onCancel={() => setConfirmOpen(false)}
        title="خروج از حساب"
        description="آیا مطمئن هستید که می‌خواهید از حساب کاربری خارج شوید؟"
        confirmText={loggingOut ? "در حال خروج…" : "خروج"}
        variant="danger"
      />
    </div>
  );
}

/** Full desktop sidebar (hidden on screens < lg). */
function DesktopSidebar() {
  const collapsed = useUIStore((s) => s.collapsed);
  const toggleCollapsed = useUIStore((s) => s.toggleCollapsed);

  return (
    <motion.aside
      animate={{ width: collapsed ? 76 : 264 }}
      transition={{ duration: 0.2, ease: "easeInOut" }}
      className="sticky top-0 hidden h-screen shrink-0 flex-col border-l border-sidebar-border bg-sidebar lg:flex"
    >
      <div className="flex h-16 items-center px-3">
        <Brand collapsed={collapsed} />
      </div>
      <NavList collapsed={collapsed} />
      <UserFooter collapsed={collapsed} />
      <button
        type="button"
        onClick={toggleCollapsed}
        aria-label={collapsed ? "باز کردن نوار کناری" : "جمع کردن نوار کناری"}
        className="absolute -end-3 top-20 flex size-6 items-center justify-center rounded-full border border-border bg-background text-muted-foreground shadow-sm transition-colors hover:text-foreground"
      >
        <ChevronLeftIcon
          className={cn(
            "size-3.5 transition-transform",
            // RTL sidebar sits on the right (border-l): point toward the edge
            // when expanded (collapse), and inward when collapsed (expand).
            !collapsed && "rotate-180",
          )}
        />
      </button>
    </motion.aside>
  );
}

/** Mobile drawer sidebar (sheet). */
function MobileSidebar() {
  const open = useUIStore((s) => s.mobileOpen);
  const setOpen = useUIStore((s) => s.setMobileOpen);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-72 gap-0 p-0">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <div className="flex h-16 items-center border-b border-sidebar-border px-3">
          <Brand collapsed={false} />
        </div>
        <NavList collapsed={false} onNavigate={() => setOpen(false)} />
        <UserFooter collapsed={false} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}

/** Sidebar container: desktop rail + mobile drawer. */
export function Sidebar() {
  return (
    <TooltipProvider delay={100}>
      <DesktopSidebar />
      <MobileSidebar />
    </TooltipProvider>
  );
}

/** Convenience trigger button for opening the mobile drawer. */
export { SheetTrigger as SidebarMobileTrigger };
