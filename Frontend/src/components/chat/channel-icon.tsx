"use client";

import * as React from "react";
import {
  Hash,
  Building2,
  Home,
  Briefcase,
  Landmark,
  Scale,
  TrendingUp,
  KeyRound,
  Sparkles,
  Megaphone,
  Users,
  Coins,
  ShieldCheck,
  Flame,
  MapPin,
  Award,
  PhoneCall,
  Calendar,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ChannelIconOption {
  id: string;
  label: string;
  icon: LucideIcon;
}

export const CHANNEL_ICON_LIST: ChannelIconOption[] = [
  { id: "hash", label: "عمومی", icon: Hash },
  { id: "building", label: "املاک و سازه‌ها", icon: Building2 },
  { id: "home", label: "مسکونی و ویلایی", icon: Home },
  { id: "briefcase", label: "تجاری و اداری", icon: Briefcase },
  { id: "landmark", label: "سرمایه‌گذاری / کلنگی", icon: Landmark },
  { id: "scale", label: "امور حقوقی و اسناد", icon: Scale },
  { id: "trending-up", label: "فروش و معاملات", icon: TrendingUp },
  { id: "key", label: "رهن و اجاره", icon: KeyRound },
  { id: "sparkles", label: "فایل‌های ویژه و لوکس", icon: Sparkles },
  { id: "megaphone", label: "اطلاعیه‌ها و اعلانات", icon: Megaphone },
  { id: "users", label: "تیم و هماهنگی همکاران", icon: Users },
  { id: "coins", label: "کمیسیون و تسویه مالی", icon: Coins },
  { id: "shield", label: "نکات مهم و امنیتی", icon: ShieldCheck },
  { id: "flame", label: "فرصت‌های فوری و داغ", icon: Flame },
  { id: "map-pin", label: "فایل‌های منطقه‌ای", icon: MapPin },
  { id: "award", label: "فایل‌ها و افراد برتر", icon: Award },
  { id: "phone", label: "پیگیری تماس و لید", icon: PhoneCall },
  { id: "calendar", label: "جلسات و اتاق قرارداد", icon: Calendar },
];

export function getChannelIconComponent(iconId?: string): LucideIcon {
  if (!iconId) return Hash;
  const match = CHANNEL_ICON_LIST.find((item) => item.id === iconId);
  return match ? match.icon : Hash;
}

export function ChannelIcon({
  iconId,
  className,
}: {
  iconId?: string;
  className?: string;
}) {
  const IconComponent = getChannelIconComponent(iconId);
  return <IconComponent className={className} />;
}
