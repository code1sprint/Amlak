/**
 * AMLAK CRM — User & Auth Store (Zustand)
 * ---------------------------------------
 * Staff management + JWT session against the Go API.
 */

import { create } from "zustand";

import type {
  CreateUserInput,
  PaginationMeta,
  QueryParams,
  UpdateUserInput,
  User,
} from "@/types";
import * as userService from "@/services/user-service";
import * as authService from "@/services/auth-service";
import { ApiError } from "@/services/http-client";
import { usePermissionStore } from "@/store/permission-store";
import { isAssignableStaffRole } from "@/lib/crm-access";

interface UserState {
  users: User[];
  /** Active SUPER_ADMIN / MANAGER / CONSULTANT for assignment pickers and consultant display. */
  assignees: User[];
  currentUser: User | null;
  isAuthenticated: boolean;
  authLoading: boolean;
  authError: string | null;
  sessionReady: boolean;

  loading: boolean;
  error: string | null;
  pagination: PaginationMeta;
  search: string;
  page: number;
  limit: number;

  /** True while logout is in flight. */
  loggingOut: boolean;

  fetchUsers: () => Promise<void>;
  /** Load active assignable staff for «مشاور مسئول» / consultant selects. */
  fetchAssignees: () => Promise<void>;
  getUserById: (id: string) => Promise<User | null>;
  createUser: (data: CreateUserInput) => Promise<User>;
  updateUser: (id: string, data: UpdateUserInput) => Promise<User>;
  setUserActive: (id: string, isActive: boolean) => Promise<User>;
  deleteUser: (id: string) => Promise<boolean>;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  setCurrentUser: (user: User) => void;

  /** Update own profile via /users/me. */
  updateMe: (
    data: Pick<
      UpdateUserInput,
      "name" | "email" | "phone" | "twoFactorEnabled" | "securityEmailAlerts"
    >,
  ) => Promise<User>;
  uploadAvatar: (file: Blob, filename?: string) => Promise<User>;
  deleteAvatar: () => Promise<User>;
  /** Admin: set avatar for any user by id. */
  uploadUserAvatar: (
    id: string,
    file: Blob,
    filename?: string,
  ) => Promise<User>;
  /** Admin: remove avatar for any user by id. */
  deleteUserAvatar: (id: string) => Promise<User>;
  /** Change own password; refreshes tokens and keeps this device logged in. */
  changePassword: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<User>;

  initSession: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  /** End current session (revoke refresh token + clear local state). */
  logout: () => Promise<void>;
  /** End all sessions for this user on the server, then clear local state. */
  logoutAll: () => Promise<void>;
}

const initialPagination: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

function mapApiError(err: unknown, fallback: string): string {
  if (err instanceof ApiError) {
    if (err.status === 401) {
      if (/current password/i.test(err.message)) {
        return "رمز عبور فعلی نادرست است";
      }
      return "ایمیل یا رمز عبور نادرست است";
    }
    if (err.status === 403) return "دسترسی مجاز نیست";
    if (err.status === 429) {
      return "تلاش‌های زیاد؛ چند دقیقه بعد دوباره امتحان کنید";
    }
    if (err.status === 400) {
      if (/at least 8/i.test(err.message)) {
        return "رمز عبور جدید باید حداقل ۸ نویسه باشد";
      }
      if (/different/i.test(err.message)) {
        return "رمز جدید باید با رمز فعلی متفاوت باشد";
      }
    }
    if (err.message) return err.message;
  }
  if (err instanceof Error && err.message === "Invalid credentials") {
    return "ایمیل یا رمز عبور نادرست است";
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export const useUserStore = create<UserState>((set, get) => {
  const buildParams = (): QueryParams => {
    const { page, limit, search } = get();
    return { page, limit, search, sortBy: "name", sortOrder: "asc" };
  };

  const applyUser = (user: User | null) => {
    if (user) {
      authService.saveStoredUserJson(user);
      set({ currentUser: user, isAuthenticated: true, authError: null });
    } else {
      authService.clearSession();
      set({ currentUser: null, isAuthenticated: false });
    }
  };

  return {
    users: [],
    assignees: [],
    currentUser: null,
    isAuthenticated: false,
    authLoading: false,
    authError: null,
    sessionReady: false,
    loggingOut: false,
    loading: false,
    error: null,
    pagination: initialPagination,
    search: "",
    page: 1,
    limit: 10,

    async fetchUsers() {
      set({ loading: true, error: null });
      try {
        const { data, pagination } = await userService.getUsers(buildParams());
        set({ users: data, pagination, loading: false });
      } catch (err) {
        set({
          loading: false,
          error: mapApiError(err, "بارگذاری کاربران ناموفق بود"),
        });
      }
    },

    async fetchAssignees() {
      try {
        const data = await userService.getActiveUsers();
        set({
          assignees: data.filter(
            (u) => u.isActive && isAssignableStaffRole(u.role),
          ),
        });
      } catch (err) {
        set({
          assignees: [],
          error: mapApiError(err, "بارگذاری مشاوران ناموفق بود"),
        });
      }
    },

    async getUserById(id) {
      return userService.getUserById(id);
    },

    async createUser(data) {
      set({ loading: true });
      try {
        const created = await userService.createUser(data);
        await get().fetchUsers();
        return created;
      } catch (err) {
        // Form dialog shows validation (e.g. password policy) — keep list error clear.
        set({ loading: false });
        throw new Error(mapApiError(err, "ایجاد کاربر ناموفق بود"));
      }
    },

    async updateUser(id, data) {
      set({ loading: true });
      try {
        const updated = await userService.updateUser(id, data);
        await get().fetchUsers();
        return updated;
      } catch (err) {
        set({ loading: false });
        throw new Error(mapApiError(err, "به‌روزرسانی کاربر ناموفق بود"));
      }
    },

    async setUserActive(id, isActive) {
      set({ loading: true, error: null });
      try {
        const updated = await userService.setUserActive(id, isActive);
        await get().fetchUsers();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: mapApiError(err, "تغییر وضعیت کاربر ناموفق بود"),
        });
        throw err;
      }
    },

    async deleteUser(id) {
      await get().setUserActive(id, false);
      return true;
    },

    setSearch(search) {
      set({ search, page: 1 });
      void get().fetchUsers();
    },

    setPage(page) {
      set({ page });
      void get().fetchUsers();
    },

    setCurrentUser(user) {
      applyUser(user);
    },

    async updateMe(data) {
      const updated = await userService.updateMe(data);
      applyUser(updated);
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
      }));
      return updated;
    },

    async uploadAvatar(file, filename) {
      const updated = await userService.uploadAvatar(file, filename);
      applyUser(updated);
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
      }));
      return updated;
    },

    async deleteAvatar() {
      const updated = await userService.deleteAvatar();
      applyUser(updated);
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
      }));
      return updated;
    },

    async uploadUserAvatar(id, file, filename) {
      const updated = await userService.uploadUserAvatar(id, file, filename);
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
        currentUser:
          state.currentUser?.id === updated.id ? updated : state.currentUser,
      }));
      if (get().currentUser?.id === updated.id) {
        authService.saveStoredUserJson(updated);
      }
      return updated;
    },

    async deleteUserAvatar(id) {
      const updated = await userService.deleteUserAvatar(id);
      set((state) => ({
        users: state.users.map((u) => (u.id === updated.id ? updated : u)),
        currentUser:
          state.currentUser?.id === updated.id ? updated : state.currentUser,
      }));
      if (get().currentUser?.id === updated.id) {
        authService.saveStoredUserJson(updated);
      }
      return updated;
    },

    async changePassword(currentPassword, newPassword) {
      try {
        const user = await authService.changePassword(
          currentPassword,
          newPassword,
        );
        applyUser(user);
        return user;
      } catch (err) {
        throw new Error(mapApiError(err, "تغییر رمز عبور ناموفق بود"));
      }
    },

    async initSession() {
      set({ authLoading: true });
      try {
        const user = await authService.resolveSession();
        applyUser(user);
      } catch {
        applyUser(null);
      } finally {
        set({ authLoading: false, sessionReady: true });
      }
    },

    async login(email, password) {
      set({ authLoading: true, authError: null });
      try {
        const user = await authService.authenticate(email, password);
        applyUser(user);
        set({ authLoading: false });
        return user;
      } catch (err) {
        set({
          authLoading: false,
          authError: mapApiError(
            err,
            "ورود ناموفق بود. لطفاً دوباره تلاش کنید.",
          ),
        });
        throw err;
      }
    },

    async logout() {
      set({ loggingOut: true, authError: null });
      try {
        await authService.logoutRemote();
      } finally {
        usePermissionStore.getState().reset();
        set({
          currentUser: null,
          isAuthenticated: false,
          users: [],
          assignees: [],
          pagination: initialPagination,
          search: "",
          page: 1,
          loggingOut: false,
          authLoading: false,
        });
        authService.clearSession();
      }
    },

    async logoutAll() {
      set({ loggingOut: true, authError: null });
      try {
        await authService.logoutAllRemote();
      } finally {
        usePermissionStore.getState().reset();
        set({
          currentUser: null,
          isAuthenticated: false,
          users: [],
          assignees: [],
          pagination: initialPagination,
          search: "",
          page: 1,
          loggingOut: false,
          authLoading: false,
        });
        authService.clearSession();
      }
    },
  };
});
