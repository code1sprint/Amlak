import { toPersianDigits } from "@/lib/jalali";

export function clampMasterRooms(rooms?: number, masterRooms?: number): number {
  const total = Math.max(0, rooms ?? 0);
  const master = masterRooms ?? 0;
  if (!Number.isFinite(master) || master < 0) return 0;
  return Math.min(Math.trunc(master), total);
}

export function regularRooms(rooms?: number, masterRooms?: number): number {
  return Math.max(0, (rooms ?? 0) - clampMasterRooms(rooms, masterRooms));
}

/** e.g. «۳ خواب (۲ مستر و ۱ عادی)». */
export function formatRoomsBreakdown(rooms?: number, masterRooms?: number): string {
  const total = rooms ?? 0;
  if (total <= 0) return "بدون خواب";
  const master = clampMasterRooms(total, masterRooms);
  const regular = total - master;
  const parts: string[] = [];
  if (master > 0) parts.push(`${toPersianDigits(master)} مستر`);
  if (regular > 0) parts.push(`${toPersianDigits(regular)} عادی`);
  return `${toPersianDigits(total)} خواب (${parts.join(" و ")})`;
}
