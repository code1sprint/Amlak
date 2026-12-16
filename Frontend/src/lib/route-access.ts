/**
 * Resolve which module / role gate applies to a dashboard pathname.
 */

import { NAV_ITEMS, type NavItem } from "@/constants";
import { PermissionModule, type UserRole, type AmlakFeatureFlag } from "@/types";

export type RouteAccessRule = {
  /** Path prefix matched (longest wins). */
  href: string;
  label?: string;
  module: PermissionModule;
  roles?: UserRole[];
  /** When true, any authenticated user may open the route. */
  alwaysAllow?: boolean;
  featureFlag?: AmlakFeatureFlag;
};

/** Routes reachable by any authenticated user (not gated by module VIEW). */
const ALWAYS_ALLOW: RouteAccessRule[] = [
  {
    href: "/dashboard",
    module: PermissionModule.CUSTOMERS,
    alwaysAllow: true,
  },
  {
    // Profile + security are self-service; SETTINGS.VIEW only gates the System tab.
    href: "/settings",
    module: PermissionModule.SETTINGS,
    alwaysAllow: true,
  },
  {
    href: "/trash",
    label: "سطل زباله",
    module: PermissionModule.SETTINGS,
    alwaysAllow: true,
    featureFlag: "trash",
  },
  {
    href: "/notifications",
    module: PermissionModule.SETTINGS,
    alwaysAllow: true,
  },
  {
    href: "/support",
    module: PermissionModule.SETTINGS,
    alwaysAllow: true,
  },
];

function fromNavItems(): RouteAccessRule[] {
  return NAV_ITEMS.filter((item) => item.href !== "/dashboard").map(
    (item: NavItem) => ({
      href: item.href,
      label: item.label,
      module: item.module,
      roles: item.roles,
      alwaysAllow: item.alwaysAllow,
      featureFlag: item.featureFlag,
    }),
  );
}

/** Longest-prefix match for the current pathname. */
export function resolveRouteAccess(pathname: string): RouteAccessRule | null {
  const normalized = pathname.replace(/\/$/, "") || "/";
  const rules = [...ALWAYS_ALLOW, ...fromNavItems()];

  let best: RouteAccessRule | null = null;
  for (const rule of rules) {
    const href = rule.href.replace(/\/$/, "") || "/";
    const matches =
      normalized === href || normalized.startsWith(`${href}/`);
    if (!matches) continue;
    if (!best || rule.href.length > best.href.length) {
      best = rule;
    }
  }
  return best;
}
