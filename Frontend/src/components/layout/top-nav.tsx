"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BellIcon,
  Building2Icon,
  LogOutIcon,
  MailIcon,
  MenuIcon,
  PhoneIcon,
  SettingsIcon,
  ShieldCheckIcon,
  UserIcon,
} from "lucide-react";

import { NAV_ITEMS, USER_ROLE_LABELS, USER_ROLE_COLORS, PermissionAction, PermissionModule } from "@/constants";
import { useUIStore } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import { Button } from "@/components/ui/button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobalSearchPalette } from "@/components/layout/global-search-palette";
import { PanelDateTime } from "@/components/layout/panel-datetime";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { LiveLocationToggle } from "@/components/layout/live-location-toggle";
import { ConfirmDialog } from "@/components/shared";
import { cn } from "@/lib/utils";
import { navigateToLogin } from "@/lib/crm-url";
import { resolveMediaUrl } from "@/utils/media";
import { getPropertyById } from "@/services/property-service";

const PATH_SEGMENT_LABELS: Record<string, string> = {
  new: "جدید",
  edit: "ویرایش",
  search: "جستجو",
  archive: "آرشیو",
  reports: "گزارش‌ها",
  settings: "تنظیمات",
  support: "پشتیبانی",
  map: "نقشه",
  "live-location": "موقعیت زنده",
  permissions: "دسترسی‌ها",
  customers: "مشتریان",
  leads: "سرنخ‌ها",
  users: "کاربران",
  dashboard: "داشبورد",
};

/** Build a breadcrumb trail from the current pathname using NAV_ITEMS. */
function useBreadcrumbs() {
  const pathname = usePathname();
  const [propertyCode, setPropertyCode] = React.useState<string | null>(null);

  React.useEffect(() => {
    const match = pathname.match(/^\/properties\/([^/]+)(?:\/edit)?\/?$/);
    const id = match?.[1];
    if (!id || id === "new") {
      setPropertyCode(null);
      return;
    }
    let cancelled = false;
    void getPropertyById(id).then((p) => {
      if (!cancelled) setPropertyCode(p?.code?.trim() || null);
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  return React.useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const trail: { label: string; href?: string }[] = [
      { label: "خانه", href: "/dashboard" },
    ];
    let acc = "";
    for (let i = 0; i < segments.length; i++) {
      const segment = segments[i]!;
      acc += `/${segment}`;
      const navMatch = NAV_ITEMS.find((item) => item.href === acc);
      let label =
        navMatch?.label ??
        PATH_SEGMENT_LABELS[segment] ??
        segment.charAt(0).toUpperCase() + segment.slice(1);

      // /properties/:id → show property code instead of raw id
      if (
        segments[i - 1] === "properties" &&
        segment !== "new" &&
        propertyCode
      ) {
        label = propertyCode;
      }

      trail.push({ label, href: acc });
    }
    return trail;
  }, [pathname, propertyCode]);
}

/** Bell icon — disabled until notifications ship in a future release. */
function NotificationsMenu() {
  const [hintVisible, setHintVisible] = React.useState(false);
  const dismissTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearDismissTimer = React.useCallback(() => {
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
  }, []);

  const showHint = React.useCallback(() => {
    clearDismissTimer();
    setHintVisible(true);
    dismissTimer.current = setTimeout(() => {
      setHintVisible(false);
      dismissTimer.current = null;
    }, 10_000);
  }, [clearDismissTimer]);

  React.useEffect(() => () => clearDismissTimer(), [clearDismissTimer]);

  return (
    <div
      className="relative"
      onMouseEnter={showHint}
      onMouseLeave={() => {
        clearDismissTimer();
        setHintVisible(false);
      }}
      onFocus={showHint}
      onBlur={() => {
        clearDismissTimer();
        setHintVisible(false);
      }}
    >
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="اعلان‌ها"
        aria-disabled="true"
        disabled
        className="relative cursor-not-allowed opacity-45"
      >
        <BellIcon className="size-4" />
      </Button>
      <span
        role="tooltip"
        className={cn(
          "pointer-events-none absolute top-full z-50 mt-2 whitespace-nowrap rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md transition-opacity duration-500 end-0",
          hintVisible ? "opacity-100" : "opacity-0",
        )}
      >
        در آپدیت بعدی اضافه می‌شود
      </span>
    </div>
  );
}

/** Avatar dropdown with profile popup + settings/logout links. */
function UserMenu() {
  const currentUser = useUserStore((s) => s.currentUser);
  const logout = useUserStore((s) => s.logout);
  const loggingOut = useUserStore((s) => s.loggingOut);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const permissions = usePermissionStore((s) => s.permissions);
  const activeRole = usePermissionStore((s) => s.activeRole);
  void permissions;
  void activeRole;
  // SETTINGS.VIEW only unlocks the System tab — profile/security are always available.
  const canViewSystemSettings = hasPermission(
    PermissionModule.SETTINGS,
    PermissionAction.VIEW,
  );
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const name = currentUser?.name ?? "کاربر مهمان";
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
      toast.success("از حساب خود خارج شدید");
      navigateToLogin(router);
    } catch {
      toast.error("خروج ناموفق بود");
    }
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="rounded-full"
              aria-label="منوی کاربر"
              disabled={loggingOut}
            >
              <Avatar size="sm">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={name} />
                ) : null}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </Button>
          }
        />
        <DropdownMenuContent align="end" className="w-80 p-0">
          <div className="border-b border-border/60 bg-muted/30 p-4">
            <div className="flex items-start gap-3">
              <Avatar className="size-12">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={name} />
                ) : null}
                <AvatarFallback className="text-sm">{initials}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div>
                  <p className="truncate text-sm font-semibold text-foreground">
                    {name}
                  </p>
                  {currentUser ? (
                    <span
                      className={cn(
                        "mt-1 inline-flex rounded-md px-2 py-0.5 text-[11px] font-medium",
                        USER_ROLE_COLORS[currentUser.role],
                      )}
                    >
                      {USER_ROLE_LABELS[currentUser.role]}
                    </span>
                  ) : null}
                </div>
                {currentUser?.email ? (
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <MailIcon className="size-3.5 shrink-0" />
                    <span dir="ltr" className="truncate text-left">
                      {currentUser.email}
                    </span>
                  </p>
                ) : null}
                {currentUser?.phone ? (
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <PhoneIcon className="size-3.5 shrink-0" />
                    <span dir="ltr">{currentUser.phone}</span>
                  </p>
                ) : null}
                {currentUser?.department ? (
                  <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    <Building2Icon className="size-3.5 shrink-0" />
                    <span className="truncate">{currentUser.department}</span>
                  </p>
                ) : null}
              </div>
            </div>
            <Link
              href="/settings?tab=profile"
              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-accent"
            >
              <UserIcon className="size-3.5" />
              مشاهده و ویرایش پروفایل
            </Link>
          </div>

          <div className="p-1.5">
            <DropdownMenuItem render={<Link href="/settings?tab=profile" />}>
              <UserIcon className="size-4" />
              پروفایل
            </DropdownMenuItem>
            {canViewSystemSettings ? (
              <DropdownMenuItem render={<Link href="/settings?tab=system" />}>
                <SettingsIcon className="size-4" />
                تنظیمات سیستم
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem
              render={<Link href="/settings?tab=security" />}
            >
              <ShieldCheckIcon className="size-4" />
              امنیت حساب
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              variant="destructive"
              disabled={loggingOut}
              onClick={() => setConfirmOpen(true)}
            >
              <LogOutIcon className="size-4" />
              {loggingOut ? "در حال خروج…" : "خروج از حساب"}
            </DropdownMenuItem>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmOpen}
        onConfirm={() => void handleLogout()}
        onCancel={() => setConfirmOpen(false)}
        title="خروج از حساب"
        description="آیا مطمئن هستید که می‌خواهید از حساب کاربری خارج شوید؟"
        confirmText={loggingOut ? "در حال خروج…" : "خروج"}
        variant="danger"
      />
    </>
  );
}

/** Application top navigation bar. */
export function TopNav() {
  const setMobileOpen = useUIStore((s) => s.setMobileOpen);
  const breadcrumbs = useBreadcrumbs();

  return (
    // z-[60] keeps the live clock above dialog/sheet overlays (z-50)
    <header className="sticky top-0 z-[60] flex h-16 items-center gap-2 border-b border-border/60 bg-background/90 px-3 backdrop-blur-md md:gap-3 md:px-6">
      {/* Mobile menu trigger */}
      <Button
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="باز کردن منو"
      >
        <MenuIcon className="size-5" />
      </Button>

      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 items-center sm:flex">
        <ol className="flex items-center gap-1.5 truncate text-sm text-muted-foreground">
          {breadcrumbs.map((crumb, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-1.5">
                {crumb.href && !isLast ? (
                  <Link href={crumb.href} className="truncate transition-colors hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={cn("truncate", isLast ? "font-medium text-foreground" : "")}>
                    {crumb.label}
                  </span>
                )}
                {!isLast ? <span className="opacity-40">/</span> : null}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="min-w-0 flex-1 sm:hidden" />

      {/* Live clock — in header so it never covers page content */}
      <PanelDateTime />

      {/* Right cluster */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <GlobalSearchPalette />
        <NotificationsMenu />
        <LiveLocationToggle />
        <ThemeSwitcher />
        <div className="mx-1 h-6 w-px bg-border" />
        <UserMenu />
      </div>
    </header>
  );
}
