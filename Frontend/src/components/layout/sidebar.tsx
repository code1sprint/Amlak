"use client";

import * as React from "react";
import Image from "next/image";
import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDownIcon, ChevronLeftIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import {
  NAV_GROUP_LABELS,
  NAV_GROUP_ORDER,
  NAV_ITEMS,
  type NavItem,
  PermissionAction,
  USER_ROLE_LABELS,
} from "@/constants";
import { useUIStore, resolveEffectiveFestiveMode } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import { useChatStore } from "@/store/chat-store";
import { useLicenseStore } from "@/store/license-store";
import { hasLicenseFeature } from "@/lib/license-helpers";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Sheet,
  SheetContent,
  SheetHeader,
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
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { resolveNavIcon } from "@/components/layout/nav-icons";
import { BrandLogo } from "@/components/brand/brand-logo";
import { ChristmasLogoAccent } from "@/components/layout/christmas-decor";
import { resolveChristmasSidebarHeaderSrc } from "@/components/layout/christmas-decor-utils";
import { resolveAgencyBrandTokens } from "@/lib/brand-color";
import { useMounted } from "@/hooks/use-mounted";
import { useAgency } from "@/components/agency-provider";
import { resolveMediaUrl } from "@/utils/media";

const COLLAPSED_GROUPS_STORAGE_KEY = "amlak_sidebar_collapsed_groups";

function subscribePaletteAttr(callback: () => void) {
  if (typeof document === "undefined") return () => {};
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-palette"],
  });
  return () => observer.disconnect();
}

function getPaletteAttrSnapshot(): "navy" | null {
  if (typeof document === "undefined") return null;
  return document.documentElement.dataset.palette === "navy" ? "navy" : null;
}

/** Shared brand/logo block rendered at the top of the sidebar. */
function Brand({ collapsed }: { collapsed: boolean }) {
  const { agency } = useAgency();
  const mounted = useMounted();
  const { resolvedTheme } = useTheme();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);
  const isDark = mounted && resolvedTheme === "dark";
  const domPalette = React.useSyncExternalStore(
    subscribePaletteAttr,
    getPaletteAttrSnapshot,
    () => null,
  );
  const palette =
    domPalette ?? resolveAgencyBrandTokens(agency.primaryColor).palette;

  if (isFestive && !collapsed) {
    const headerSrc = resolveChristmasSidebarHeaderSrc({ isDark, palette });
    return (
      <Link
        href="/dashboard"
        aria-label={`${agency.name} CRM`}
        className="mx-auto block w-[164px] rounded-lg transition-transform duration-200 hover:scale-[1.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
      >
        <Image
          src={headerSrc}
          alt="پنل املاک پالیز"
          width={isDark ? 1001 : 1024}
          height={isDark ? 252 : 256}
          priority
          className="block h-auto w-full object-contain drop-shadow-xs"
        />
      </Link>
    );
  }

  return (
    <Link
      href="/dashboard"
      className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition-colors hover:bg-sidebar-accent"
    >
      <span className="relative inline-flex shrink-0">
        <BrandLogo size={36} />
        {isFestive ? <ChristmasLogoAccent /> : null}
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
}: {
  label: string;
  iconName: string;
  active: boolean;
  collapsed: boolean;
  badge?: string;
}) {
  const Icon = resolveNavIcon(iconName);
  const { pending } = useLinkStatus();

  return (
    <>
      {active ? (
        <motion.span
          layoutId="sidebar-active"
          className="festive-nav-active absolute inset-0 -z-10 rounded-lg bg-sidebar-primary"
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
            <span
              className={cn(
                "ms-auto rounded-full px-1.5 py-0.5 text-[10px] font-medium",
                active
                  ? "bg-sidebar-primary-foreground/20 text-sidebar-primary-foreground"
                  : "bg-amber-500/15 text-amber-700 dark:text-amber-400",
              )}
            >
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

function NavItemSingle({
  item,
  active,
  collapsed,
  badge,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  badge?: string;
  onNavigate?: () => void;
}) {
  if (item.disabled) {
    const disabledContent = (
      <div
        role="button"
        tabIndex={0}
        aria-disabled="true"
        onClick={(e) => {
          e.preventDefault();
          toast.info(`${item.label} هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)`);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toast.info(`${item.label} هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)`);
          }
        }}
        className={cn(
          "group relative flex min-h-11 items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors cursor-not-allowed select-none opacity-60 text-sidebar-foreground/70 hover:bg-sidebar-accent/50 md:min-h-0 md:py-2",
          collapsed && "justify-center px-0",
        )}
      >
        <NavLinkBody
          label={item.label}
          iconName={item.icon}
          active={false}
          collapsed={collapsed}
          badge={badge}
        />
      </div>
    );

    if (collapsed) {
      return (
        <Tooltip>
          <TooltipTrigger render={disabledContent} />
          <TooltipContent side="left">
            {item.label} {badge ? `(${badge})` : ""}
          </TooltipContent>
        </Tooltip>
      );
    }
    return disabledContent;
  }

  const content = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex min-h-11 items-center gap-3 rounded-lg px-2.5 py-2.5 text-sm font-medium transition-colors md:min-h-0 md:py-2",
        active
          ? "bg-sidebar-primary text-sidebar-primary-foreground font-semibold"
          : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      <NavLinkBody
        label={item.label}
        iconName={item.icon}
        active={active}
        collapsed={collapsed}
        badge={badge}
      />
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        <TooltipTrigger render={content} />
        <TooltipContent side="left">
          {item.label} {badge ? `(${badge})` : ""}
        </TooltipContent>
      </Tooltip>
    );
  }

  return content;
}

/** Nav item with collapsible children (nested submenu). */
function NavItemCollapsible({
  item,
  collapsed,
  activeHref,
  onNavigate,
}: {
  item: NavItem;
  collapsed: boolean;
  activeHref: string | null;
  onNavigate?: () => void;
}) {
  const Icon = resolveNavIcon(item.icon);
  const isChildActive = React.useMemo(() => {
    return item.children?.some(
      (sub) => sub.href === activeHref || (activeHref && activeHref.startsWith(`${sub.href}/`)),
    );
  }, [item.children, activeHref]);

  const [isOpen, setIsOpen] = React.useState<boolean>(Boolean(isChildActive));

  React.useEffect(() => {
    if (isChildActive) {
      setIsOpen(true);
    }
  }, [isChildActive]);

  if (collapsed) {
    // In collapsed rail, show main link with tooltip
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <Link
              href={item.children?.[0]?.href ?? item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center justify-center rounded-lg py-2 text-sm font-medium transition-colors",
                isChildActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground font-semibold"
                  : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
              )}
            >
              <Icon className="size-[18px] shrink-0" />
            </Link>
          }
        />
        <TooltipContent side="left">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen} className="group/collapsible-menu">
      <SidebarMenuItem>
        <CollapsibleTrigger
          render={
            <SidebarMenuButton
              isActive={Boolean(isChildActive)}
              className="min-h-11 w-full justify-between gap-2 md:min-h-0"
            >
              <div className="flex items-center gap-3">
                <Icon className="size-[18px] shrink-0" />
                <span>{item.label}</span>
              </div>
              <ChevronDownIcon
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen ? "rotate-180" : "rotate-0",
                )}
              />
            </SidebarMenuButton>
          }
        />
        <CollapsibleContent>
          <SidebarMenuSub className="mr-5 border-r border-sidebar-border pr-2 pt-1">
            {item.children?.map((subItem) => {
              const subActive = subItem.href === activeHref;
              return (
                <SidebarMenuSubItem key={subItem.href}>
                  <Link
                    href={subItem.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex min-h-10 items-center gap-2 rounded-md px-2.5 py-2 text-xs transition-colors md:min-h-0 md:py-1.5",
                      subActive
                        ? "bg-sidebar-primary text-sidebar-primary-foreground font-semibold"
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                    )}
                  >
                    <span>{subItem.label}</span>
                  </Link>
                </SidebarMenuSubItem>
              );
            })}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

/** The navigation list with collapsible groups and submenus. */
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
  const totalUnread = useChatStore((s) => s.totalUnread);
  const licenseStatus = useLicenseStore((s) => s.status);

  const items = React.useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (item.hideFromSidebar) return false;
        if (
          licenseStatus?.configured &&
          item.featureFlag &&
          !hasLicenseFeature(licenseStatus, item.featureFlag)
        ) {
          return false;
        }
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
    [activeRole, permissions, hasPermission, currentUser, licenseStatus],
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

  // Longest matching href wins
  const activeHref = React.useMemo(() => {
    const allHrefs: string[] = [];
    items.forEach((item) => {
      allHrefs.push(item.href);
      item.children?.forEach((child) => allHrefs.push(child.href));
    });

    const matches = allHrefs.filter(
      (href) => pathname === href || pathname.startsWith(`${href}/`),
    );
    if (matches.length === 0) return null;
    return matches.reduce((best, href) =>
      href.length > best.length ? href : best,
    );
  }, [pathname, items]);

  // Which group contains the currently active route
  const activeGroup = React.useMemo(() => {
    if (!activeHref) return null;
    return (
      groups.find((g) =>
        g.items.some(
          (i) =>
            i.href === activeHref ||
            i.children?.some((c) => c.href === activeHref),
        ),
      )?.group ?? null
    );
  }, [groups, activeHref]);

  // State of open/closed groups (persisted in localStorage)
  const [openGroups, setOpenGroups] = React.useState<Record<string, boolean>>(() => {
    if (typeof window === "undefined") {
      return { daily: true, tools: true, system: true };
    }
    try {
      const stored = localStorage.getItem(COLLAPSED_GROUPS_STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return { daily: true, tools: true, system: true };
  });

  // Ensure active group is always expanded when route changes
  React.useEffect(() => {
    if (activeGroup && !openGroups[activeGroup]) {
      setOpenGroups((prev) => {
        const next = { ...prev, [activeGroup]: true };
        try {
          localStorage.setItem(COLLAPSED_GROUPS_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
  }, [activeGroup, openGroups]);

  const toggleGroup = (groupKey: string) => {
    setOpenGroups((prev) => {
      const current = prev[groupKey] ?? true;
      const next = { ...prev, [groupKey]: !current };
      try {
        localStorage.setItem(COLLAPSED_GROUPS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  if (items.length === 0) {
    return (
      <p className="px-2 py-4 text-xs text-muted-foreground">
        ماژول قابل دسترسی وجود ندارد.
      </p>
    );
  }

  return (
    <nav className="flex flex-1 flex-col overflow-y-auto px-2 py-3 select-none">
      {groups.map((section, index) => {
        const isGroupOpen = openGroups[section.group] ?? true;

        // When the entire desktop sidebar is collapsed into an icon-rail:
        if (collapsed) {
          return (
            <div key={section.group} className="mt-1">
              {index > 0 ? (
                <div
                  aria-hidden
                  className="mx-2 my-2 h-px bg-sidebar-border opacity-70"
                />
              ) : null}
              <div className="flex flex-col gap-1">
                {section.items.map((item) => (
                  <SidebarMenuItem key={item.href} className="list-none">
                    <NavItemSingle
                      item={item}
                      active={item.href === activeHref}
                      collapsed={collapsed}
                      badge={
                        item.href === "/chat" && totalUnread > 0
                          ? String(totalUnread)
                          : item.badge
                      }
                      onNavigate={onNavigate}
                    />
                  </SidebarMenuItem>
                ))}
              </div>
            </div>
          );
        }

        // Expanded sidebar view: groups are collapsible with a stylish toggle header
        return (
          <Collapsible
            key={section.group}
            open={isGroupOpen}
            onOpenChange={() => toggleGroup(section.group)}
            className={cn("w-full transition-all", index > 0 && "mt-2.5")}
          >
            <SidebarGroup className="p-0">
              <CollapsibleTrigger
                render={
                  <button
                    type="button"
                    className="group/trigger flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] font-semibold tracking-wider text-muted-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
                  >
                    <span>{section.label}</span>
                    <ChevronDownIcon
                      className={cn(
                        "size-3.5 text-muted-foreground/60 transition-transform duration-200 group-hover/trigger:text-sidebar-foreground",
                        isGroupOpen ? "rotate-0" : "-rotate-90",
                      )}
                    />
                  </button>
                }
              />
              <CollapsibleContent>
                <SidebarGroupContent className="pt-1">
                  <SidebarMenu className="gap-1">
                    {section.items.map((item) => {
                      if (item.children && item.children.length > 0) {
                        return (
                          <NavItemCollapsible
                            key={item.href}
                            item={item}
                            collapsed={collapsed}
                            activeHref={activeHref}
                            onNavigate={onNavigate}
                          />
                        );
                      }

                      return (
                        <SidebarMenuItem key={item.href}>
                          <NavItemSingle
                            item={item}
                            active={item.href === activeHref}
                            collapsed={collapsed}
                            badge={
                              item.href === "/chat" && totalUnread > 0
                                ? String(totalUnread)
                                : item.badge
                            }
                            onNavigate={onNavigate}
                          />
                        </SidebarMenuItem>
                      );
                    })}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        );
      })}
    </nav>
  );
}

/** Mini user profile in the sidebar footer. */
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
        // Desktop floating shell: inset panel
        "lg:h-full lg:rounded-[var(--shell-radius)] lg:border lg:border-sidebar-border",
        "festive-shell-panel",
      )}
    >
      <div className="flex h-16 items-center px-2.5">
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
        <SheetHeader className="sr-only">
          <SheetTitle>منوی ناوبری</SheetTitle>
        </SheetHeader>
        <div className="flex min-h-16 items-center border-b border-sidebar-border px-3 py-1.5">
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
