import type { User } from "@/types";

/**
 * Resolve a staff user by id for property consultant / team display.
 * Prefer the full active-staff list; fall back to the signed-in user.
 */
export function resolveStaffUser(
  staff: User[],
  userId: string | null | undefined,
  currentUser?: User | null,
): User | undefined {
  const id = userId?.trim();
  if (!id) return undefined;
  return (
    staff.find((u) => u.id === id) ??
    (currentUser?.id === id ? currentUser : undefined)
  );
}
