/**
 * AMLAK CRM — User Service (real API)
 */

import type {
  CreateUserInput,
  PaginatedResponse,
  PublicTeamMember,
  QueryParams,
  UpdateUserInput,
  User,
  UserRole,
} from "@/types";
import { apiRequest, apiUpload } from "@/services/http-client";

/** Fetch a paginated list of users. */
export async function getUsers(
  params?: QueryParams,
): Promise<PaginatedResponse<User>> {
  return apiRequest<PaginatedResponse<User>>("/api/v1/users", {
    query: {
      page: params?.page,
      limit: params?.limit,
      search: params?.search,
      sortBy: params?.sortBy,
      sortOrder: params?.sortOrder,
      role: params?.filters?.role as string | undefined,
      isActive:
        params?.filters?.isActive === undefined
          ? undefined
          : Boolean(params.filters.isActive),
    },
  });
}

/** Get a single user by id. */
export async function getUserById(id: string): Promise<User | null> {
  try {
    return await apiRequest<User>(`/api/v1/users/${id}`);
  } catch {
    return null;
  }
}

/** Create a new user. */
export async function createUser(data: CreateUserInput): Promise<User> {
  return apiRequest<User>("/api/v1/users", {
    method: "POST",
    body: data,
  });
}

/** Update an existing user. */
export async function updateUser(
  id: string,
  data: UpdateUserInput,
): Promise<User> {
  return apiRequest<User>(`/api/v1/users/${id}`, {
    method: "PUT",
    body: data,
  });
}

/** Activate or deactivate a user. */
export async function setUserActive(
  id: string,
  isActive: boolean,
): Promise<User> {
  return apiRequest<User>(`/api/v1/users/${id}/status`, {
    method: "PATCH",
    body: { isActive },
  });
}

/** Deactivate user only — hard delete of accounts is not supported. Prefer setUserActive. */
export async function deleteUser(id: string): Promise<boolean> {
  await setUserActive(id, false);
  return true;
}

/** Return users (first page, large limit) sorted by name. */
export async function getAllUsers(): Promise<User[]> {
  const res = await getUsers({
    page: 1,
    limit: 100,
    sortBy: "name",
    sortOrder: "asc",
  });
  return res.data;
}

/** Active users for assignment dropdowns. */
export async function getActiveUsers(): Promise<User[]> {
  return apiRequest<User[]>("/api/v1/users/active");
}

/** Public team members for the landing agents section (no auth). */
export async function getPublicTeam(): Promise<PublicTeamMember[]> {
  return apiRequest<PublicTeamMember[]>("/api/v1/team", {
    auth: false,
  });
}

/** Current authenticated user profile. */
export async function getMe(): Promise<User> {
  return apiRequest<User>("/api/v1/users/me");
}

/** Update own profile (name / email / phone / security prefs). */
export async function updateMe(
  data: Pick<
    UpdateUserInput,
    | "name"
    | "email"
    | "phone"
    | "twoFactorEnabled"
    | "securityEmailAlerts"
  >,
): Promise<User> {
  return apiRequest<User>("/api/v1/users/me", {
    method: "PUT",
    body: data,
  });
}

/** Upload avatar image (multipart field: avatar). */
export async function uploadAvatar(file: Blob, filename = "avatar.webp"): Promise<User> {
  const form = new FormData();
  form.append("avatar", file, filename);
  return apiUpload<User>("/api/v1/users/me/avatar", form);
}

/** Remove current user's avatar. */
export async function deleteAvatar(): Promise<User> {
  return apiRequest<User>("/api/v1/users/me/avatar", {
    method: "DELETE",
  });
}

/** Admin: upload avatar for a specific user. */
export async function uploadUserAvatar(
  id: string,
  file: Blob,
  filename = "avatar.webp",
): Promise<User> {
  const form = new FormData();
  form.append("avatar", file, filename);
  return apiUpload<User>(`/api/v1/users/${id}/avatar`, form);
}

/** Admin: remove avatar for a specific user. */
export async function deleteUserAvatar(id: string): Promise<User> {
  return apiRequest<User>(`/api/v1/users/${id}/avatar`, {
    method: "DELETE",
  });
}

/** Find all users having a given role. */
export async function getUsersByRole(role: UserRole): Promise<User[]> {
  const res = await getUsers({
    page: 1,
    limit: 100,
    sortBy: "name",
    sortOrder: "asc",
    filters: { role },
  });
  return res.data;
}
