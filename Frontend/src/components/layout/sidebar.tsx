"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Building2, ChevronLeftIcon } from "lucide-react";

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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { resolveNavIcon } from "@/components/layout/nav-icons";

/** Shared brand/logo block rendered at the top of the sidebar. */
function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-sidebar-accent"
    >
      <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <Building2 className="size-5" />
      </span>
      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.span
            initial={{ opacity: 0, width: 0 }}
            animate={{ opacity: 1, width: "auto" }}
            exit={{ opacity: 0, width: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden whitespace-nowrap font-heading text-base font-bold tracking-tight text-sidebar-foreground"
          >
            املک <span className="font-light text-muted-foreground">سی‌آر‌ام</span>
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

function NavLink({ href, label, iconName, active, collapsed, onClick }: NavLinkProps) {
  const Icon = resolveNavIcon(iconName);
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
      {active ? (
        <motion.span
          layoutId="sidebar-active"
          className="absolute inset-0 -z-10 rounded-lg bg-sidebar-primary"
          transition={{ type: "spring", stiffness: 400, damping: 32 }}
        />
      ) : null}
      <Icon className="size-[18px] shrink-0" />
      {!collapsed ? <span className="truncate">{label}</span> : null}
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
  // Subscribe to the underlying state slices so the list re-renders when the
  // active role or permission matrix change (not just when the stable
  // `hasPermission` function reference is captured).
  const activeRole = usePermissionStore((s) => s.activeRole);
  const permissions = usePermissionStore((s) => s.permissions);
  const hasPermission = usePermissionStore((s) => s.hasPermission);

  // Recompute whenever the role or permission matrix changes.
  const items = React.useMemo(
    () =>
      NAV_ITEMS.filter((item) =>
        hasPermission(item.module, PermissionAction.VIEW),
      ),
    [activeRole, permissions, hasPermission],
  );

  if (items.length === 0) {
    return (
      <p className="px-2 py-4 text-xs text-muted-foreground">No accessible modules.</p>
    );
  }

  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 py-3">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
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

/** Mini user profile rendered in the sidebar footer. */
function UserFooter({ collapsed }: { collapsed: boolean }) {
  const currentUser = useUserStore((s) => s.currentUser);
  const name = currentUser?.name ?? "Guest";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="border-t border-sidebar-border p-2">
      <Link
        href="/settings"
        className={cn(
          "flex items-center gap-2.5 rounded-lg p-2 transition-colors hover:bg-sidebar-accent",
          collapsed && "justify-center",
        )}
      >
        <Avatar size="sm">
          {currentUser?.avatar ? (
            <AvatarImage src={currentUser.avatar} alt={name} />
          ) : null}
          <AvatarFallback>{initials}</AvatarFallback>
        </Avatar>
        {!collapsed ? (
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-sidebar-foreground">{name}</p>
            <p className="truncate text-xs text-muted-foreground">
              {currentUser ? USER_ROLE_LABELS[currentUser.role] : "—"}
            </p>
          </div>
        ) : null}
      </Link>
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
        <ChevronLeftIcon className={cn("size-3.5 transition-transform", collapsed && "rotate-180")} />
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
        <UserFooter collapsed={false} />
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
