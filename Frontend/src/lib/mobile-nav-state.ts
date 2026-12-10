import { PermissionModule } from "@/types";

export type QuickCreateKind = "property" | "customer" | "lead" | "activity";

export interface MobileNavSlot {
  id: string;
  label: string;
  href: string;
  icon: string;
}

export interface QuickCreateAction {
  kind: QuickCreateKind;
  label: string;
  description: string;
  href?: string;
}

interface CandidateSlot extends MobileNavSlot {
  module?: PermissionModule;
  alwaysAllow?: boolean;
}

const PRIMARY_SLOTS: readonly CandidateSlot[] = [
  {
    id: "properties",
    label: "املاک",
    href: "/properties",
    icon: "Building2",
    module: PermissionModule.PROPERTIES,
  },
  {
    id: "follow-ups",
    label: "پیگیری‌ها",
    href: "/follow-ups",
    icon: "BellRing",
    module: PermissionModule.ACTIVITIES,
  },
  {
    id: "leads",
    label: "لیدها",
    href: "/leads",
    icon: "Kanban",
    module: PermissionModule.LEADS,
  },
  {
    id: "customers",
    label: "مشتریان",
    href: "/customers",
    icon: "Users",
    module: PermissionModule.CUSTOMERS,
  },
];

const FALLBACK_SLOTS: readonly CandidateSlot[] = [
  {
    id: "dashboard",
    label: "داشبورد",
    href: "/dashboard",
    icon: "LayoutDashboard",
    alwaysAllow: true,
  },
  {
    id: "deals",
    label: "معاملات",
    href: "/deals",
    icon: "Handshake",
    module: PermissionModule.DEALS,
  },
  {
    id: "settings",
    label: "تنظیمات",
    href: "/settings",
    icon: "Settings",
    alwaysAllow: true,
  },
  {
    id: "support",
    label: "پشتیبانی",
    href: "/support",
    icon: "LifeBuoy",
    alwaysAllow: true,
  },
];

const QUICK_CREATE_CANDIDATES: ReadonlyArray<
  QuickCreateAction & { module: PermissionModule }
> = [
  {
    kind: "property",
    label: "ثبت فایل جدید",
    description: "افزودن ملک به فایلینگ",
    href: "/properties/new",
    module: PermissionModule.PROPERTIES,
  },
  {
    kind: "customer",
    label: "ثبت مشتری جدید",
    description: "ایجاد پرونده مشتری جدید",
    module: PermissionModule.CUSTOMERS,
  },
  {
    kind: "lead",
    label: "ثبت لید جدید",
    description: "ثبت تقاضای خرید یا اجاره در قیف",
    module: PermissionModule.LEADS,
  },
  {
    kind: "activity",
    label: "ثبت پیگیری جدید",
    description: "زمان‌بندی تماس، بازدید یا یادآور",
    module: PermissionModule.ACTIVITIES,
  },
];

/** Whether the bottom navigation bar should render on mobile viewports. */
export function shouldShowMobileBottomNav(params: {
  pathname: string;
  hasOpenModal: boolean;
  assistantOpen: boolean;
  chatDrawerOpen: boolean;
}): boolean {
  const { pathname, hasOpenModal, assistantOpen, chatDrawerOpen } = params;
  if (hasOpenModal || assistantOpen || chatDrawerOpen) return false;
  if (pathname === "/chat" || pathname.startsWith("/chat/")) return false;
  if (pathname === "/assistant" || pathname.startsWith("/assistant/")) return false;
  if (pathname === "/properties/new" || pathname.startsWith("/properties/new/")) return false;
  if (/^\/properties\/[^/]+\/edit(?:\/|$)/.test(pathname)) return false;
  return true;
}

/** Whether `<main>` needs extra bottom clearance so content isn't occluded by MobileBottomNav. */
export function needsMobileBottomNavPadding(pathname: string): boolean {
  if (pathname === "/chat" || pathname.startsWith("/chat/")) return false;
  if (pathname === "/assistant" || pathname.startsWith("/assistant/")) return false;
  if (pathname === "/properties/new" || pathname.startsWith("/properties/new/")) return false;
  if (/^\/properties\/[^/]+\/edit(?:\/|$)/.test(pathname)) return false;
  return true;
}

/** Resolve up to 4 unique nav items split evenly around the center `+` button. */
export function resolveMobileNavSlots(
  canView: (module: PermissionModule) => boolean,
): { beforeFab: MobileNavSlot[]; afterFab: MobileNavSlot[] } {
  const allowed: MobileNavSlot[] = [];
  const seen = new Set<string>();

  for (const candidate of [...PRIMARY_SLOTS, ...FALLBACK_SLOTS]) {
    if (allowed.length >= 4) break;
    if (seen.has(candidate.href)) continue;
    const ok = candidate.alwaysAllow || (candidate.module ? canView(candidate.module) : false);
    if (!ok) continue;
    seen.add(candidate.href);
    allowed.push({
      id: candidate.id,
      label: candidate.label,
      href: candidate.href,
      icon: candidate.icon,
    });
  }

  return {
    beforeFab: allowed.slice(0, 2),
    afterFab: allowed.slice(2, 4),
  };
}

/** Resolve quick-create drawer items gated by module create permissions. */
export function resolveQuickCreateActions(
  canCreate: (module: PermissionModule) => boolean,
): QuickCreateAction[] {
  return QUICK_CREATE_CANDIDATES.filter((item) => canCreate(item.module)).map(
    ({ kind, label, description, href }) => ({
      kind,
      label,
      description,
      href,
    }),
  );
}
