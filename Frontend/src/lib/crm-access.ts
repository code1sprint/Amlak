import { UserRole } from "@/types";

/** Branch managers and super-admins see all CRM cartables. */
export function isCrmManagerRole(
  role: string | UserRole | null | undefined,
): boolean {
  return role === UserRole.SUPER_ADMIN || role === UserRole.MANAGER;
}

/**
 * Agency-wide KPI / reports scope: managers always, or any role with REPORTS:VIEW_ORG.
 * Pass `hasViewOrg` from `hasPermission(REPORTS, VIEW_ORG)`.
 */
export function canViewOrgReports(
  role: string | UserRole | null | undefined,
  hasViewOrg: boolean,
): boolean {
  return isCrmManagerRole(role) || hasViewOrg;
}

/**
 * Who may pick another staff member as «مشاور مسئول» / activity assignee.
 * CONSULTANT and ASSISTANT are locked to themselves.
 */
export function canAssignStaffToOthers(
  role: string | UserRole | null | undefined,
): boolean {
  return isCrmManagerRole(role);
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
