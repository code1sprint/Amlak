"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  BellIcon,
  LogOutIcon,
  MenuIcon,
  SearchIcon,
  SettingsIcon,
  UserIcon,
} from "lucide-react";

import { NAV_ITEMS, USER_ROLE_LABELS } from "@/constants";
import { useUIStore } from "@/store/ui-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { ThemeSwitcher } from "@/components/layout/theme-switcher";

/** Mock notification list shown inside the bell dropdown. */
const MOCK_NOTIFICATIONS = [
  { id: "1", title: "سرنخ جدید واگذار شد", description: "یک سرنخ خریدار به شما اختصاص یافت.", time: "۲ دقیقه پیش" },
  { id: "2", title: "یادآوری پیگیری", description: "تماس با سارا احمدی برنامه‌ریزی شده است.", time: "۱ ساعت پیش" },
  { id: "3", title: "به‌روزرسانی وضعیت ملک", description: "ویلای الهیه به‌عنوان رزرو شده علامت‌گذاری شد.", time: "۳ ساعت پیش" },
];

/** Build a breadcrumb trail from the current pathname using NAV_ITEMS. */
function useBreadcrumbs() {
  const pathname = usePathname();
  return React.useMemo(() => {
    const segments = pathname.split("/").filter(Boolean);
    const trail: { label: string; href?: string }[] = [{ label: "خانه", href: "/dashboard" }];
    let acc = "";
    for (const segment of segments) {
      acc += `/${segment}`;
      const match = NAV_ITEMS.find((item) => item.href === acc);
      trail.push({ label: match?.label ?? segment.charAt(0).toUpperCase() + segment.slice(1), href: acc });
    }
    return trail;
  }, [pathname]);
}

/** Expandable global search input. */
function GlobalSearch() {
  const [open, setOpen] = React.useState(false);
  const [value, setValue] = React.useState("");

  return (
    <div className="relative hidden items-center md:flex">
      {open ? (
        <Input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onBlur={() => !value && setOpen(false)}
          placeholder="جستجوی مشتریان، املاک…"
          className="h-9 w-64"
          aria-label="جستجوی سراسری"
        />
      ) : (
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => setOpen(true)}
          aria-label="باز کردن جستجو"
        >
          <SearchIcon className="size-4" />
        </Button>
      )}
    </div>
  );
}

/** Bell icon with a notifications dropdown. */
function NotificationsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" aria-label="اعلان‌ها" className="relative">
            <BellIcon className="size-4" />
            <span className="absolute top-1 right-1 size-1.5 rounded-full bg-destructive" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>اعلان‌ها</span>
          <span className="text-xs font-normal text-muted-foreground">
            {MOCK_NOTIFICATIONS.length} مورد جدید
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {MOCK_NOTIFICATIONS.map((n) => (
          <DropdownMenuItem key={n.id} className="flex-col items-start gap-0.5 py-2">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-sm font-medium text-foreground">{n.title}</span>
              <span className="text-xs text-muted-foreground">{n.time}</span>
            </div>
            <span className="text-xs text-muted-foreground">{n.description}</span>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="justify-center text-sm text-primary">
          مشاهده همه اعلان‌ها
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Avatar dropdown with profile/settings/logout links. */
function UserMenu() {
  const currentUser = useUserStore((s) => s.currentUser);
  const logout = useUserStore((s) => s.logout);
  const router = useRouter();
  const name = currentUser?.name ?? "کاربر مهمان";
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  function handleLogout() {
    logout();
    toast.success("از حساب خود خارج شدید");
    router.replace("/login");
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="منوی کاربر">
            <Avatar size="sm">
              {currentUser?.avatar ? <AvatarImage src={currentUser.avatar} alt={name} /> : null}
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>
          <div className="flex flex-col">
            <span className="text-sm font-medium text-foreground">{name}</span>
            <span className="text-xs font-normal text-muted-foreground">
              {currentUser ? USER_ROLE_LABELS[currentUser.role] : "—"}
            </span>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/settings" />}>
          <UserIcon className="size-4" />
          پروفایل
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/settings" />}>
          <SettingsIcon className="size-4" />
          تنظیمات
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleLogout}>
          <LogOutIcon className="size-4" />
          خروج از حساب
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Application top navigation bar. */
export function TopNav() {
  const setMobileOpen = useUIStore((s) => s.setMobileOpen);
  const breadcrumbs = useBreadcrumbs();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-sm md:px-6">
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
        <ol className="flex items-center gap-1.5 text-sm text-muted-foreground">
          {breadcrumbs.map((crumb, i) => {
            const isLast = i === breadcrumbs.length - 1;
            return (
              <li key={`${crumb.label}-${i}`} className="flex items-center gap-1.5">
                {crumb.href && !isLast ? (
                  <Link href={crumb.href} className="transition-colors hover:text-foreground">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className={isLast ? "font-medium text-foreground" : ""}>{crumb.label}</span>
                )}
                {!isLast ? <span className="opacity-40">/</span> : null}
              </li>
            );
          })}
        </ol>
      </nav>

      <div className="flex-1 sm:hidden" />

      {/* Right cluster */}
      <div className="flex items-center gap-1">
        <GlobalSearch />
        <NotificationsMenu />
        <ThemeSwitcher />
        <div className="mx-1 h-6 w-px bg-border" />
        <UserMenu />
      </div>
    </header>
  );
}
