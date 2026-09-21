import { UserRole } from "@/types";

/** Branch managers and super-admins see all CRM cartables. */
export function isCrmManagerRole(
  role: string | UserRole | null | undefined,
): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.MANAGER;
}

/** Roles eligible for «مشاور مسئول» / primary-consultant assignment pickers. */
export const ASSIGNABLE_STAFF_ROLES: readonly UserRole[] = [
  UserRole.SUPER_ADMIN,
  UserRole.MANAGER,
  UserRole.CONSULTANT,
];

export function isAssignableStaffRole(
  role: string | UserRole | null | undefined,
): boolean {
  return (
    role === UserRole.SUPER_ADMIN ||
    role === UserRole.MANAGER ||
    role === UserRole.CONSULTANT
  );
}
