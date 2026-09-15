"use client";

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  BellRing,
  Building2,
  FolderArchive,
  Handshake,
  Kanban,
  LayoutDashboard,
  LifeBuoy,
  MapPin,
  Search,
  Settings,
  ShieldCheck,
  UserCog,
  Users,
} from "lucide-react";

/**
 * Registry mapping the icon *names* declared in `NAV_ITEMS` (constants) to
 * their actual Lucide components. Centralising this keeps the constants file
 * framework-agnostic while still rendering real icons.
 */
export const NAV_ICONS: Record<string, LucideIcon> = {
  LayoutDashboard,
  Users,
  Building2,
  BellRing,
  Kanban,
  Handshake,
  BarChart3,
  UserCog,
  Settings,
  MapPin,
  Search,
  FolderArchive,
  ShieldCheck,
  LifeBuoy,
};

/** Resolve an icon name to its Lucide component, falling back to a dot. */
export function resolveNavIcon(name: string): LucideIcon {
  return NAV_ICONS[name] ?? LayoutDashboard;
}
