"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BotIcon,
  Building2Icon,
  ChevronRightIcon,
  DownloadIcon,
  LifeBuoyIcon,
  LogOutIcon,
  MailIcon,
  MenuIcon,
  MessageSquareIcon,
  MoonIcon,
  Music2Icon,
  PhoneIcon,
  ShieldCheckIcon,
  SnowflakeIcon,
  SparklesIcon,
  SunIcon,
  UserIcon,
  VolumeXIcon,
} from "lucide-react";
import { useTheme } from "next-themes";

import {
  NAV_ITEMS,
  PermissionAction,
  PermissionModule,
  USER_ROLE_LABELS,
  USER_ROLE_COLORS,
} from "@/constants";
import { useUIStore, resolveEffectiveFestiveMode } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { useChatStore } from "@/store/chat-store";
import { usePermissionStore } from "@/store/permission-store";
import { useMounted } from "@/hooks/use-mounted";
import { toPersianDigits } from "@/lib/jalali";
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { GlobalSearchPalette } from "@/components/layout/global-search-palette";
import { PanelDateTime } from "@/components/layout/panel-datetime";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import {
  ChristmasHeaderGarland,
  ChristmasThemeToggle,
} from "@/components/layout/christmas-decor";
import { getChristmasToggleA11y } from "@/components/layout/christmas-decor-utils";
import {
  ChristmasMusicToggle,
  setChristmasMusicPlayback,
} from "@/components/layout/christmas-music-toggle";
import { getChristmasMusicA11y } from "@/components/layout/christmas-music-utils";
import { LiveLocationMenuItem } from "@/components/layout/live-location-toggle";
import { ConfirmDialog } from "@/components/shared";
import { cn } from "@/lib/utils";
import { navigateToLogin } from "@/lib/crm-url";
import { resolveMediaUrl } from "@/utils/media";
import { getPropertyById } from "@/services/property-service";
import { getCampaignById } from "@/services/marketing-service";
import { NotificationsMenu } from "@/components/layout/notifications-menu";
import { WhatsNewModal } from "@/components/changelog";
import { useChangelog } from "@/hooks/use-changelog";
import { usePwaInstall } from "@/hooks/use-pwa-install";

const PATH_SEGMENT_LABELS: Record<string, string> = {
  new: "جدید",
  edit: "ویرایش",
  search: "جستجو",
  archive: "آرشیو",
  reports: "گزارش‌ها",
  "activity-log": "لاگ فعالیت‌ها",
  settings: "تنظیمات",
  support: "پشتیبانی",
  articles: "مقالات",
  assistant: "دستیار",
  map: "نقشه",
  "live-location": "موقعیت زنده",
  permissions: "دسترسی‌ها",
  customers: "مشتریان",
  leads: "سرنخ‌ها",
  deals: "معاملات",
  properties: "املاک",
  users: "کاربران",
  dashboard: "داشبورد",
  trash: "سطل زباله",
  notifications: "اعلان‌ها",
  marketing: "مارکتینگ",
  campaigns: "کمپین‌ها",
};

const ARTICLE_BREADCRUMB_LABELS: Record<string, string> = {
  "customer-management": "مدیریت مشتریان",
  "properties-guide": "راهنمای املاک و فایلینگ",
  "leads-and-funnel": "قیف فروش و تقاضا",
  "smart-matching": "تطبیق هوشمند",
  "activities-and-followup": "پیگیری‌ها و تسک‌ها",
  "deals-management": "قرارداد و معامله",
};

/** Build a breadcrumb trail from the current pathname using NAV_ITEMS. */
function useBreadcrumbs() {
  const pathname = usePathname();
  const [propertyCode, setPropertyCode] = React.useState<string | null>(null);
  const [campaignTitle, setCampaignTitle] = React.useState<string | null>(null);

  React.useEffect(() => {
    const match = pathname.match(/^\/properties\/([^/]+)(?:\/edit)?\/?$/);
    const id = match?.[1];
    if (!id || id === "new") {
      queueMicrotask(() => setPropertyCode(null));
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

  React.useEffect(() => {
    const match = pathname.match(/^\/marketing\/campaigns\/([^/]+)\/?$/);
    const id = match?.[1];
    if (!id) {
      queueMicrotask(() => setCampaignTitle(null));
      return;
    }
    let cancelled = false;
    void getCampaignById(id)
      .then((res) => {
        if (!cancelled) setCampaignTitle(res?.campaign?.title?.trim() || null);
      })
      .catch(() => {
        if (!cancelled) setCampaignTitle(null);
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

      // /marketing/campaigns/:id → show campaign title instead of raw UUID
      if (segments[i - 2] === "marketing" && segments[i - 1] === "campaigns") {
        label = campaignTitle || "جزئیات کمپین";
      }

      // /support/articles/:slug → show Persian article label
      if (segments[i - 1] === "articles") {
        label = ARTICLE_BREADCRUMB_LABELS[segment] ?? segment;
      }

      // /support/articles and /marketing/campaigns have no dedicated index page
      const href =
        acc === "/support/articles"
          ? "/support"
          : acc === "/marketing/campaigns"
            ? "/marketing"
            : acc;

      trail.push({ label, href });
    }
    return trail;
  }, [pathname, propertyCode, campaignTitle]);
}

/** Avatar dropdown with profile popup + settings/logout links. */
function UserMenu() {
  const currentUser = useUserStore((s) => s.currentUser);
  const logout = useUserStore((s) => s.logout);
  const loggingOut = useUserStore((s) => s.loggingOut);
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);
  const setChatDrawerOpen = useChatStore((s) => s.setChatDrawerOpen);
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const toggleChristmasTheme = useUIStore((s) => s.toggleChristmasTheme);
  const christmasMusic = useUIStore((s) => s.christmasMusic);
  const { resolvedTheme, setTheme, forcedTheme } = useTheme();
  const mounted = useMounted();
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);
  const isForced = mounted && Boolean(forcedTheme);
  const isDark = mounted && (forcedTheme === "dark" || resolvedTheme === "dark");
  const { label: christmasThemeLabel } = getChristmasToggleA11y(isFestive);
  const { label: christmasMusicLabel } = getChristmasMusicA11y(
    isFestive && christmasMusic,
  );
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const { isStandalone, install } = usePwaInstall({ trackBanner: false });
  const {
    isOpen: whatsNewOpen,
    setIsOpen: setWhatsNewOpen,
    hasUnread,
    markAsRead,
    releases,
    latestRelease,
  } = useChangelog();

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
              className="relative rounded-full"
              aria-label="منوی کاربر"
              disabled={loggingOut}
            >
              <Avatar size="sm">
                {avatarUrl ? (
                  <AvatarImage src={avatarUrl} alt={name} />
                ) : null}
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              {hasUnread ? (
                <span className="absolute -top-0.5 -end-0.5 flex size-2.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/70 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full border border-background bg-primary" />
                </span>
              ) : null}
            </Button>
          }
        />
        <DropdownMenuContent
          align="end"
          className="w-[min(20rem,calc(100vw-1.5rem))] p-0"
        >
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

          <div className="p-1.5 space-y-1">
            <LiveLocationMenuItem />
            <DropdownMenuItem
              className="lg:hidden cursor-pointer"
              onClick={() => {
                setChatDrawerOpen(false);
                setAssistantOpen(true);
              }}
            >
              <BotIcon className="size-4 text-amber-500" />
              دستیار هوشمند
            </DropdownMenuItem>
            <DropdownMenuItem
              className="sm:hidden cursor-pointer"
              disabled={isForced}
              onClick={() => {
                if (!isForced) setTheme(isDark ? "light" : "dark");
              }}
            >
              {isDark ? (
                <SunIcon className="size-4" />
              ) : (
                <MoonIcon className="size-4" />
              )}
              {isForced
                ? "تم دارک سرمه‌ای (حالت کریسمس)"
                : isDark
                  ? "حالت روشن"
                  : "حالت تیره"}
            </DropdownMenuItem>
            <DropdownMenuItem
              className="sm:hidden cursor-pointer"
              onClick={toggleChristmasTheme}
            >
              <SnowflakeIcon
                className={cn(
                  "size-4",
                  isFestive && "text-[var(--festive-pine)]",
                )}
              />
              {christmasThemeLabel}
            </DropdownMenuItem>
            {isFestive ? (
              <DropdownMenuItem
                className="sm:hidden cursor-pointer"
                onClick={() => setChristmasMusicPlayback(!christmasMusic)}
              >
                {christmasMusic ? (
                  <VolumeXIcon className="size-4 text-[var(--festive-gold)]" />
                ) : (
                  <Music2Icon className="size-4" />
                )}
                {christmasMusicLabel}
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />

            {!isStandalone ? (
              <DropdownMenuItem
                onClick={() => void install()}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <DownloadIcon className="size-4 text-primary" />
                  <span>نصب اپلیکیشن</span>
                </div>
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                  وب‌اپ
                </span>
              </DropdownMenuItem>
            ) : null}

            <DropdownMenuItem
              onClick={() => setWhatsNewOpen(true)}
              className="flex items-center justify-between cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <SparklesIcon className="size-4 text-amber-500" />
                <span>تغییرات جدید و بروزرسانی‌ها</span>
              </div>
              {hasUnread ? (
                <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                  جدید
                </span>
              ) : latestRelease?.version ? (
                <span className="text-[10px] text-muted-foreground font-mono">
                  v{latestRelease.version}
                </span>
              ) : null}
            </DropdownMenuItem>

            <DropdownMenuItem render={<Link href="/settings?tab=profile" />}>
              <UserIcon className="size-4" />
              پروفایل
            </DropdownMenuItem>
            <DropdownMenuItem
              render={<Link href="/settings?tab=security" />}
            >
              <ShieldCheckIcon className="size-4" />
              امنیت حساب
            </DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/support" />}>
              <LifeBuoyIcon className="size-4" />
              مرکز پشتیبانی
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

      <WhatsNewModal
        open={whatsNewOpen}
        onOpenChange={setWhatsNewOpen}
        releases={releases}
        onAcknowledge={markAsRead}
      />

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
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);
  const setChatDrawerOpen = useChatStore((s) => s.setChatDrawerOpen);
  const totalUnread = useChatStore((s) => s.totalUnread);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  usePermissionStore((s) => s.activeRole);
  usePermissionStore((s) => s.permissions);
  const canAccessChat = hasPermission(PermissionModule.CHAT, PermissionAction.VIEW);
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const mounted = useMounted();
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);
  const breadcrumbs = useBreadcrumbs();
  const pathname = usePathname();
  const router = useRouter();
  const { isStandalone } = usePwaInstall({ trackBanner: false });
  const isDeepRoute = pathname !== "/dashboard" && pathname !== "/";
  const currentTitle = breadcrumbs[breadcrumbs.length - 1]?.label ?? "داشبورد";

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex min-h-16 h-[calc(4rem+env(safe-area-inset-top))] pt-[env(safe-area-inset-top)] shrink-0 items-center gap-2 border-b border-border/60 bg-background/90 px-3 backdrop-blur-md md:gap-3 md:px-6",
        // Desktop floating shell: separate rounded bar on the canvas (lg:relative provides garland anchor)
        "lg:relative lg:top-auto lg:h-16 lg:pt-0 lg:rounded-[var(--shell-radius)] lg:border lg:border-border lg:bg-card lg:backdrop-blur-none",
        isFestive && "festive-shell-panel",
      )}
    >
      {isFestive ? <ChristmasHeaderGarland /> : null}
      {/* Mobile standalone back button for sub-routes */}
      {isStandalone && isDeepRoute ? (
        <Button
          variant="ghost"
          size="icon-sm"
          className="lg:hidden text-foreground hover:bg-muted"
          onClick={handleBack}
          aria-label="بازگشت به صفحه قبل"
        >
          <ChevronRightIcon className="size-5" />
        </Button>
      ) : null}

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

      <div className="min-w-0 flex-1 sm:hidden">
        <p className="truncate text-sm font-semibold text-foreground">
          {currentTitle}
        </p>
      </div>

      {/* Live clock — in header so it never covers page content */}
      <PanelDateTime />

      {/* Right cluster */}
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
        <GlobalSearchPalette />
        {canAccessChat ? (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="relative lg:hidden"
            aria-label="چت همکاران"
            onClick={() => {
              setAssistantOpen(false);
              setChatDrawerOpen(true);
            }}
          >
            <MessageSquareIcon className="size-4" />
            {totalUnread > 0 ? (
              <span className="absolute -top-0.5 -start-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-0.5 text-[10px] font-medium text-destructive-foreground">
                {totalUnread > 99 ? "۹۹+" : toPersianDigits(totalUnread)}
              </span>
            ) : null}
          </Button>
        ) : null}
        <NotificationsMenu />
        <div className="hidden sm:flex sm:items-center sm:gap-0.5">
          <ChristmasMusicToggle />
          <ChristmasThemeToggle />
          <ThemeSwitcher />
        </div>
        <div className="mx-1 hidden h-6 w-px bg-border sm:block" />
        <UserMenu />
      </div>
    </header>
  );
}
