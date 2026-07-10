/**
 * AMLAK CRM — Activity visuals
 * ----------------------------
 * Maps activity types to their Lucide icon component and color tokens. Kept in
 * one place so the card, calendar and table all render a consistent icon set.
 */

import {
  BellIcon,
  FileTextIcon,
  MailIcon,
  MapPinIcon,
  MessageCircleIcon,
  PhoneIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";

import { ActivityType } from "@/types";
import { ACTIVITY_TYPE_COLORS } from "@/constants";

/** Icon for a given activity type. */
export function activityIcon(type: ActivityType): LucideIcon {
  switch (type) {
    case ActivityType.CALL:
      return PhoneIcon;
    case ActivityType.MEETING:
      return UsersIcon;
    case ActivityType.VISIT:
      return MapPinIcon;
    case ActivityType.REMINDER:
      return BellIcon;
    case ActivityType.NOTE:
      return FileTextIcon;
    case ActivityType.EMAIL:
      return MailIcon;
    case ActivityType.WHATSAPP:
      return MessageCircleIcon;
    default:
      return FileTextIcon;
  }
}

/** Tailwind color classes for a given activity type (from constants). */
export function activityColor(type: ActivityType): string {
  return ACTIVITY_TYPE_COLORS[type];
}
