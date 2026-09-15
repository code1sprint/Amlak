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
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="مدیریت کاربران"
        description="مدیریت کارکنان، مشاوران و نقش‌های سازمانی"
        breadcrumbs={breadcrumbs}
        actions={
          <Button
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
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-3 text-right font-semibold">کاربر</th>
                <th className="hidden px-4 py-3 text-right font-semibold md:table-cell">
                  تماس
                </th>
                <th className="px-4 py-3 text-right font-semibold">نقش</th>
                <th className="hidden px-4 py-3 text-right font-semibold sm:table-cell">
                  وضعیت
                </th>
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
                    <div className="flex items-center gap-3">
                      <Avatar>
                        {resolveMediaUrl(user.avatar, user.updatedAt) ? (
                          <AvatarImage
                            src={resolveMediaUrl(user.avatar, user.updatedAt)}
                            alt={user.name}
                          />
                        ) : null}
                        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{user.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                    {user.phone || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[user.role]}`}
                    >
                      {USER_ROLE_LABELS[user.role]}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 sm:table-cell">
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
                        title={user.isActive ? "غیرفعال کردن" : "فعال کردن"}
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
          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
              <span className="text-muted-foreground">
                صفحه {pagination.page} از {pagination.totalPages} (
                {pagination.total} کاربر)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage(page - 1)}
                >
                  قبلی
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage(page + 1)}
                >
                  بعدی
                </Button>
              </div>
            </div>
          ) : null}
        </div>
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
      <DialogContent className="sm:max-w-md">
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
          <div className="grid grid-cols-2 gap-3">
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
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              انصراف
            </Button>
            <Button type="submit">{editing ? "ذخیره" : "ایجاد"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
