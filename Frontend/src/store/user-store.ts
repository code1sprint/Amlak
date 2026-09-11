/**
 * AMLAK CRM — User & Auth Store (Zustand)
 * ---------------------------------------
 * Staff management state PLUS the simulated authenticated session. The
 * `currentUser` field is the single source of truth for "who is logged in".
 *
 * Authentication state:
 *  - `isAuthenticated`  boolean flag.
 *  - `authLoading`      true while a login/session-restore is in flight.
 *  - `authError`        last auth error message (null when none).
 *  - `initSession()`    restores a persisted session from localStorage.
 *  - `login(email, pw)` validates credentials and sets `currentUser`.
 *  - `logout()`         clears the session and persists its removal.
 *
 * NOTE: `currentUser` is also read by permission/role-aware components, so it
 * stays here to avoid breaking existing consumers.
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

interface UserState {
  users: User[];
  /** Authenticated user (null until login / session restore completes). */
  currentUser: User | null;
  /** Whether a user is currently authenticated. */
  isAuthenticated: boolean;
  /** True while login or session-restore is in flight. */
  authLoading: boolean;
  /** Last authentication error message (null when none). */
  authError: string | null;
  /** Whether the initial session check has finished (hydration guard). */
  sessionReady: boolean;

  // Staff CRUD -----------------------------------------------------------
  loading: boolean;
  error: string | null;
  pagination: PaginationMeta;
  search: string;
  page: number;
  limit: number;

  fetchUsers: () => Promise<void>;
  getUserById: (id: string) => Promise<User | null>;
  createUser: (data: CreateUserInput) => Promise<User>;
  updateUser: (id: string, data: UpdateUserInput) => Promise<User>;
  setUserActive: (id: string, isActive: boolean) => Promise<User>;
  /** @deprecated Prefer setUserActive */
  deleteUser: (id: string) => Promise<boolean>;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  /** Switch the current user imperatively (kept for backwards compat). */
  setCurrentUser: (user: User) => void;

  // Auth -----------------------------------------------------------------
  /** Restore an existing session from localStorage (call on app mount). */
  initSession: () => Promise<void>;
  /** Authenticate with email + password. Returns the user on success. */
  login: (email: string, password: string) => Promise<User>;
  /** Clear the current session and persisted token. */
  logout: () => void;
}

const initialPagination: PaginationMeta = {
  page: 1,
  limit: 10,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPrevPage: false,
};

export const useUserStore = create<UserState>((set, get) => {
  const buildParams = (): QueryParams => {
    const { page, limit, search } = get();
    return { page, limit, search, sortBy: "name", sortOrder: "asc" };
  };

  /** Set the current user + persist/clear the session. */
  const applyUser = (user: User | null) => {
    if (user) {
      authService.saveSession(user.id);
      set({ currentUser: user, isAuthenticated: true, authError: null });
    } else {
      authService.clearSession();
      set({ currentUser: null, isAuthenticated: false });
    }
  };

  return {
    users: [],
    currentUser: null,
    isAuthenticated: false,
    authLoading: false,
    authError: null,
    sessionReady: false,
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
          error: err instanceof Error ? err.message : "Failed to load users",
        });
      }
    },

    async getUserById(id) {
      return userService.getUserById(id);
    },

    async createUser(data) {
      set({ loading: true, error: null });
      try {
        const created = await userService.createUser(data);
        await get().fetchUsers();
        return created;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to create user",
        });
        throw err;
      }
    },

    async updateUser(id, data) {
      set({ loading: true, error: null });
      try {
        const updated = await userService.updateUser(id, data);
        await get().fetchUsers();
        return updated;
      } catch (err) {
        set({
          loading: false,
          error: err instanceof Error ? err.message : "Failed to update user",
        });
        throw err;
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
          error:
            err instanceof Error ? err.message : "Failed to update user status",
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

    // ---- Auth ----------------------------------------------------------

    async initSession() {
      const persistedId = authService.readSession();
      if (!persistedId) {
        set({ sessionReady: true });
        return;
      }
      set({ authLoading: true });
      try {
        const user = await authService.resolveSession(persistedId);
        if (user) {
          applyUser(user);
        } else {
          applyUser(null);
        }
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
        if (!user) {
          set({
            authLoading: false,
            authError: "ایمیل یا رمز عبور نادرست است",
          });
          throw new Error("Invalid credentials");
        }
        applyUser(user);
        set({ authLoading: false });
        return user;
      } catch (err) {
        set({
          authLoading: false,
          authError:
            err instanceof Error && err.message === "Invalid credentials"
              ? "ایمیل یا رمز عبور نادرست است"
              : "ورود ناموفق بود. لطفاً دوباره تلاش کنید.",
        });
        throw err;
      }
    },

    logout() {
      applyUser(null);
    },
  };
});
