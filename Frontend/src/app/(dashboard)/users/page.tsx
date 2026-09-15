"use client";

/**
 * AMLAK CRM — Users Page
 * Staff management against the real API (create/edit/activate).
 */

import * as React from "react";
import { motion } from "framer-motion";
import {
  EyeIcon,
  EyeOffIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  UserCogIcon,
  UserCheckIcon,
  UserXIcon,
} from "lucide-react";
import { toast } from "sonner";

import { USER_ROLE_LABELS, UserRole } from "@/constants";
import type {
  CreateUserInput,
  UpdateUserInput,
  User,
  UserRole as UR,
} from "@/types";
import { useUserStore } from "@/store/user-store";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchBar,
  type Breadcrumb,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getInitials, formatDate } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";

const ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "badge-violet",
  [UserRole.MANAGER]: "badge-info",
  [UserRole.CONSULTANT]: "badge-success",
  [UserRole.ASSISTANT]: "badge-warning",
};

export default function UsersPage() {
  const {
    users,
    loading,
    error,
    search,
    pagination,
    page,
    fetchUsers,
    setSearch,
    setPage,
    createUser,
    updateUser,
    setUserActive,
  } = useUserStore();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<User | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<User | null>(null);
  const [searchInput, setSearchInput] = React.useState(search);

  React.useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  async function handleSubmit(data: CreateUserInput | UpdateUserInput) {
    try {
      if (editing) {
        await updateUser(editing.id, data as UpdateUserInput);
        toast.success("کاربر به‌روزرسانی شد");
      } else {
        await createUser(data as CreateUserInput);
        toast.success("کاربر جدید ایجاد شد");
      }
      setFormOpen(false);
      setEditing(null);
    } catch {
      toast.error("عملیات ناموفق بود");
    }
  }

  async function handleToggleStatus() {
    if (!statusTarget) return;
    const next = !statusTarget.isActive;
    try {
      await setUserActive(statusTarget.id, next);
      toast.success(next ? "کاربر فعال شد" : "کاربر غیرفعال شد");
      setStatusTarget(null);
    } catch {
      toast.error("تغییر وضعیت ناموفق بود");
    }
  }

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "کاربران" },
  ];

  return (
    <div className="space-y-4 p-3 sm:space-y-6 sm:p-4 md:p-6">
      <PageHeader
        title="مدیریت کاربران"
        description="مدیریت کارکنان، مشاوران و نقش‌های سازمانی"
        breadcrumbs={breadcrumbs}
        actions={
          <Button
            className="w-full sm:w-auto"
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            <PlusIcon className="h-4 w-4" />
            افزودن کاربر
          </Button>
        }
      />

      <div className="w-full max-w-md">
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          onDebouncedChange={setSearch}
          placeholder="جستجوی کاربر..."
        />
      </div>

      {error ? (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/50" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <EmptyState
          icon={UserCogIcon}
          title="کاربری یافت نشد"
          description="کاربر جدیدی اضافه کنید یا فیلترها را تغییر دهید."
        />
      ) : (
        <>
          {/* Mobile / tablet card list */}
          <div className="space-y-3 md:hidden">
            {users.map((user, idx) => (
              <UserCard
                key={user.id}
                user={user}
                index={idx}
                onEdit={() => {
                  setEditing(user);
                  setFormOpen(true);
                }}
                onToggleStatus={() => setStatusTarget(user)}
              />
            ))}
            {pagination.totalPages > 1 ? (
              <UsersPagination
                page={page}
                pagination={pagination}
                onPageChange={setPage}
              />
            ) : null}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-xl border md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="bg-muted/40">
                  <tr>
                    <th className="px-4 py-3 text-right font-semibold">کاربر</th>
                    <th className="px-4 py-3 text-right font-semibold">تماس</th>
                    <th className="px-4 py-3 text-right font-semibold">نقش</th>
                    <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
                    <th className="hidden px-4 py-3 text-right font-semibold lg:table-cell">
                      تاریخ عضویت
                    </th>
                    <th className="px-4 py-3 text-center font-semibold">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user, idx) => (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.03 }}
                      className="border-t hover:bg-muted/30"
                    >
                      <td className="px-4 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <Avatar className="shrink-0">
                            {resolveMediaUrl(user.avatar, user.updatedAt) ? (
                              <AvatarImage
                                src={resolveMediaUrl(
                                  user.avatar,
                                  user.updatedAt,
                                )}
                                alt={user.name}
                              />
                            ) : null}
                            <AvatarFallback>
                              {getInitials(user.name)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <div className="truncate font-medium">
                              {user.name}
                            </div>
                            <div className="truncate text-xs text-muted-foreground">
                              {user.email}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {user.phone || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[user.role]}`}
                        >
                          {USER_ROLE_LABELS[user.role]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            user.isActive ? "badge-success" : "badge-warning"
                          }`}
                        >
                          {user.isActive ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                        {formatDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditing(user);
                              setFormOpen(true);
                            }}
                          >
                            <PencilIcon className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={`h-8 w-8 ${
                              user.isActive
                                ? "text-destructive hover:text-destructive/80"
                                : "text-emerald-600 hover:text-emerald-500"
                            }`}
                            onClick={() => setStatusTarget(user)}
                            title={
                              user.isActive ? "غیرفعال کردن" : "فعال کردن"
                            }
                          >
                            {user.isActive ? (
                              <UserXIcon className="h-4 w-4" />
                            ) : (
                              <UserCheckIcon className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.totalPages > 1 ? (
              <UsersPagination
                page={page}
                pagination={pagination}
                onPageChange={setPage}
                className="border-t"
              />
            ) : null}
          </div>
        </>
      )}

      <UserFormDialog
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />

      <ConfirmDialog
        open={!!statusTarget}
        onConfirm={handleToggleStatus}
        onCancel={() => setStatusTarget(null)}
        title={
          statusTarget?.isActive ? "غیرفعال کردن کاربر" : "فعال کردن کاربر"
        }
        description={
          statusTarget?.isActive
            ? `آیا از غیرفعال کردن «${statusTarget?.name}» مطمئن هستید؟ کاربر دیگر نمی‌تواند وارد شود.`
            : `آیا از فعال کردن «${statusTarget?.name}» مطمئن هستید؟`
        }
        confirmText={statusTarget?.isActive ? "غیرفعال کردن" : "فعال کردن"}
        variant={statusTarget?.isActive ? "danger" : "default"}
      />
    </div>
  );
}

interface FormProps {
  open: boolean;
  editing: User | null;
  onClose: () => void;
  onSubmit: (data: CreateUserInput | UpdateUserInput) => void;
}

function UserCard({
  user,
  index,
  onEdit,
  onToggleStatus,
}: {
  user: User;
  index: number;
  onEdit: () => void;
  onToggleStatus: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: index * 0.03 }}
      className="rounded-xl border bg-card p-3"
    >
      <div className="flex items-start gap-3">
        <Avatar className="shrink-0">
          {resolveMediaUrl(user.avatar, user.updatedAt) ? (
            <AvatarImage
              src={resolveMediaUrl(user.avatar, user.updatedAt)}
              alt={user.name}
            />
          ) : null}
          <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate font-medium leading-snug">{user.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                {user.email}
              </p>
            </div>
            <div className="flex shrink-0 gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={onEdit}
              >
                <PencilIcon className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 ${
                  user.isActive
                    ? "text-destructive hover:text-destructive/80"
                    : "text-emerald-600 hover:text-emerald-500"
                }`}
                onClick={onToggleStatus}
                title={user.isActive ? "غیرفعال کردن" : "فعال کردن"}
              >
                {user.isActive ? (
                  <UserXIcon className="h-4 w-4" />
                ) : (
                  <UserCheckIcon className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[user.role]}`}
            >
              {USER_ROLE_LABELS[user.role]}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                user.isActive ? "badge-success" : "badge-warning"
              }`}
            >
              {user.isActive ? "فعال" : "غیرفعال"}
            </span>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-xs text-muted-foreground">
            {user.phone ? <span>{user.phone}</span> : null}
            {user.department ? <span>{user.department}</span> : null}
            <span>عضویت: {formatDate(user.createdAt)}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function UsersPagination({
  page,
  pagination,
  onPageChange,
  className,
}: {
  page: number;
  pagination: {
    page: number;
    totalPages: number;
    total: number;
    hasPrevPage: boolean;
    hasNextPage: boolean;
  };
  onPageChange: (page: number) => void;
  className?: string;
}) {
  return (
    <div
      className={`flex flex-col gap-3 px-1 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-4 ${className ?? ""}`}
    >
      <span className="text-center text-muted-foreground sm:text-start">
        صفحه {pagination.page} از {pagination.totalPages} ({pagination.total}{" "}
        کاربر)
      </span>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          className="flex-1 sm:flex-none"
          disabled={!pagination.hasPrevPage}
          onClick={() => onPageChange(page - 1)}
        >
          قبلی
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="flex-1 sm:flex-none"
          disabled={!pagination.hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          بعدی
        </Button>
      </div>
    </div>
  );
}

function UserFormDialog({ open, editing, onClose, onSubmit }: FormProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [role, setRole] = React.useState<UR>(UserRole.CONSULTANT);
  const [department, setDepartment] = React.useState("");

  const canRevealPassword =
    currentUser?.role === UserRole.SUPER_ADMIN &&
    !!editing &&
    editing.role !== UserRole.SUPER_ADMIN &&
    typeof editing.password === "string" &&
    editing.password.length > 0;

  React.useEffect(() => {
    if (editing) {
      setName(editing.name);
      setEmail(editing.email);
      setPhone(editing.phone || "");
      setRole(editing.role);
      setDepartment(editing.department || "");
      setPassword(editing.password ?? "");
      setShowPassword(false);
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setShowPassword(false);
      setRole(UserRole.CONSULTANT);
      setDepartment("");
    }
  }, [editing, open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (!editing && password.trim().length < 6) {
      toast.error("رمز عبور باید حداقل ۶ کاراکتر باشد");
      return;
    }
    if (editing) {
      const payload: UpdateUserInput = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        role,
        department: department.trim(),
        isActive: editing.isActive,
        avatar: editing.avatar ?? "",
      };
      const nextPassword = password.trim();
      const unchanged =
        canRevealPassword && nextPassword === (editing.password ?? "").trim();
      if (nextPassword && !unchanged) {
        payload.password = nextPassword;
      }
      onSubmit(payload);
      return;
    }
    onSubmit({
      name: name.trim(),
      email: email.trim(),
      password: password.trim(),
      phone: phone.trim(),
      role,
      department: department.trim(),
      isActive: true,
      avatar: "",
    } satisfies CreateUserInput);
  }

  const passwordLabel = editing
    ? canRevealPassword
      ? "رمز عبور"
      : "رمز عبور جدید (اختیاری)"
    : "رمز عبور";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {editing ? "ویرایش کاربر" : "افزودن کاربر جدید"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="u-name">نام و نام خانوادگی</Label>
            <Input
              id="u-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-email">ایمیل</Label>
            <div className="relative">
              <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="u-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="pl-9"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-password">{passwordLabel}</Label>
            <div className="relative">
              <Input
                id="u-password"
                type={showPassword ? "text" : "password"}
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required={!editing}
                minLength={editing ? undefined : 6}
                autoComplete="new-password"
                className="pl-9 text-left"
                placeholder={
                  editing
                    ? canRevealPassword
                      ? undefined
                      : "خالی بگذارید اگر تغییر نمی‌دهید"
                    : "حداقل ۶ کاراکتر"
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                aria-label={showPassword ? "پنهان کردن رمز" : "نمایش رمز"}
              >
                {showPassword ? (
                  <EyeOffIcon className="h-4 w-4" />
                ) : (
                  <EyeIcon className="h-4 w-4" />
                )}
              </button>
            </div>
            {canRevealPassword ? (
              <p className="text-xs text-muted-foreground">
                رمز فعلی برای مدیر ارشد قابل مشاهده است؛ در صورت تغییر، همین‌جا
                ذخیره می‌شود.
              </p>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="u-phone">تلفن</Label>
            <div className="relative">
              <PhoneIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="u-phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="u-role">نقش</Label>
              <SelectField
                id="u-role"
                value={role}
                onValueChange={(v) => setRole(v as UR)}
                triggerClassName="h-9"
                options={Object.values(UserRole).map((r) => ({
                  value: r,
                  label: USER_ROLE_LABELS[r],
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="u-dept">دپارتمان</Label>
              <Input
                id="u-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="flex-col-reverse gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="w-full sm:w-auto"
              onClick={onClose}
            >
              انصراف
            </Button>
            <Button type="submit" className="w-full sm:w-auto">
              {editing ? "ذخیره" : "ایجاد"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
