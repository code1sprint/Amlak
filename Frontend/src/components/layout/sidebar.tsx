"use client";

import * as React from "react";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeftIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  NAV_GROUP_LABELS,
  NAV_GROUP_ORDER,
  NAV_ITEMS,
  PermissionAction,
  USER_ROLE_LABELS,
} from "@/constants";
import { useUIStore } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import { useChatStore } from "@/store/chat-store";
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
import { resolveMediaUrl } from "@/utils/media";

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
  badge?: string;
  disabled?: boolean;
  onClick?: () => void;
}

function NavLinkBody({
  label,
  iconName,
  active,
  collapsed,
  badge,
  disabled,
}: {
  label: string;
  iconName: string;
  active: boolean;
  collapsed: boolean;
  badge?: string;
  disabled?: boolean;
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
      {!collapsed ? (
        <>
          <span className="truncate">{label}</span>
          {badge ? (
            <span className="ms-auto rounded-full bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-700 dark:text-amber-400">
              {badge}
            </span>
          ) : null}
        </>
      ) : null}
      {!badge ? (
        <span
          aria-hidden
          className={cn(
            "ms-auto size-1.5 shrink-0 rounded-full bg-current transition-opacity",
            collapsed && "absolute end-1.5 top-1.5",
            pending ? "opacity-70" : "opacity-0",
          )}
        />
      ) : null}
    </>
  );
}

function NavLink({
  href,
  label,
  iconName,
  active,
  collapsed,
  badge,
  disabled,
  onClick,
}: NavLinkProps) {
  if (disabled) {
    const disabledContent = (
      <div
        role="button"
        tabIndex={0}
        aria-disabled="true"
        onClick={(e) => {
          e.preventDefault();
          toast.info(`${label} هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)`);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toast.info(`${label} هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)`);
          }
        }}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors cursor-not-allowed select-none opacity-60 text-sidebar-foreground/70 hover:bg-sidebar-accent/50",
          collapsed && "justify-center px-0",
        )}
      >
        <NavLinkBody
          label={label}
          iconName={iconName}
          active={false}
          collapsed={collapsed}
          badge={badge}
          disabled={disabled}
        />
      </div>
    );

    if (collapsed) {
      return (
        <Tooltip>
          <TooltipTrigger render={disabledContent} />
          <TooltipContent side="right">
            {label} {badge ? `(${badge})` : ""}
          </TooltipContent>
        </Tooltip>
      );
    }
    return disabledContent;
  }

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
        badge={badge}
        disabled={disabled}
      />
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={content} />
        <TooltipContent side="right">
          {label} {badge ? `(${badge})` : ""}
        </TooltipContent>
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
        if (item.hideFromSidebar) return false;
        // Self-service routes stay visible regardless of SETTINGS matrix.
        if (
          item.alwaysAllow ||
          item.href === "/dashboard" ||
          item.href === "/settings" ||
          item.href === "/trash" ||
          item.href === "/support"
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

  const groups = React.useMemo(
    () =>
      NAV_GROUP_ORDER.map((group) => ({
        group,
        label: NAV_GROUP_LABELS[group],
        items: items.filter((item) => item.group === group),
      })).filter((section) => section.items.length > 0),
    [items],
  );

  // Longest matching href wins so nested paths do not also highlight a parent item.
  const totalUnread = useChatStore((s) => s.totalUnread);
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
    <nav className="flex flex-1 flex-col overflow-y-auto px-2 py-3">
      {groups.map((section, index) => (
        <div
          key={section.group}
          className={cn(index > 0 && (collapsed ? "mt-2" : "mt-3"))}
        >
          {!collapsed ? (
            <p className="px-2.5 pb-1 text-[11px] font-medium tracking-wide text-muted-foreground/70">
              {section.label}
            </p>
          ) : index > 0 ? (
            <div
              aria-hidden
              className="mx-2 mb-2 h-px bg-sidebar-border"
            />
          ) : null}
          <div className="flex flex-col gap-1">
            {section.items.map((item) => (
              <NavLink
                key={item.href}
                href={item.href}
                label={item.label}
                iconName={item.icon}
                active={item.href === activeHref}
                collapsed={collapsed}
                badge={item.href === "/chat" && totalUnread > 0 ? String(totalUnread) : item.badge}
                disabled={item.disabled}
                onClick={onNavigate}
              />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}

/** Mini user profile in the sidebar footer (logout lives in the top-nav menu). */
function UserFooter({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const currentUser = useUserStore((s) => s.currentUser);

  const name = currentUser?.name ?? "Guest";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  const avatarUrl = resolveMediaUrl(currentUser?.avatar, currentUser?.updatedAt);

  return (
    <div className="border-t border-sidebar-border p-2">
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
      className={cn(
        "sticky top-0 hidden h-screen shrink-0 flex-col border-l border-sidebar-border bg-sidebar lg:flex",
        // Desktop floating shell: inset panel (parent supplies gap via padding)
        "lg:h-full lg:rounded-[var(--shell-radius)] lg:border lg:border-sidebar-border",
      )}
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
