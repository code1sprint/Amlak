"use client";

import {
  BarChart3,
  BellRing,
  Bot,
  Building2,
  FolderArchive,
  Handshake,
  Inbox,
  Kanban,
  LayoutDashboard,
  LifeBuoy,
  LocateFixed,
  MapPin,
  Megaphone,
  MessageSquare,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCog,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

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
  Bot,
  Kanban,
  Handshake,
  BarChart3,
  UserCog,
  Settings,
  MapPin,
  LocateFixed,
  Search,
  FolderArchive,
  Inbox,
  ShieldCheck,
  MessageSquare,
  LifeBuoy,
  Megaphone,
  Trash2,
  ScrollText,
};

/** Resolve an icon name to its Lucide component, falling back to a dot. */
export function resolveNavIcon(name: string): LucideIcon {
  return NAV_ICONS[name] ?? LayoutDashboard;
}
