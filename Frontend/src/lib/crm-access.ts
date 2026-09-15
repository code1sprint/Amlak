import { UserRole } from "@/types";

/** Branch managers and super-admins see all CRM cartables. */
export function isCrmManagerRole(
  role: string | UserRole | null | undefined,
): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.MANAGER;
}
