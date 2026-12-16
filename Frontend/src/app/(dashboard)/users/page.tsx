"use client";

/**
 * AMLAK CRM — Users Page
 * Staff management against the real API (create/edit/activate).
 */

import * as React from "react";
import { motion } from "framer-motion";
import {
  CameraIcon,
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
  SecurityPolicy,
  UpdateUserInput,
  User,
  UserRole as UR,
} from "@/types";
import { PermissionAction, PermissionModule } from "@/types";
import { useUserStore } from "@/store/user-store";
import { usePermissionStore } from "@/store/permission-store";
import * as securityPolicyService from "@/services/security-policy-service";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchBar,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type Breadcrumb,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/select-field";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AvatarCropDialog } from "@/modules/settings/avatar-crop-dialog";
import { useLicenseStore } from "@/store/license-store";
import { getInitials, formatDate } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import {
  normalizePasswordPolicy,
  passwordPolicyHint,
  validatePasswordAgainstPolicy,
} from "@/utils/password-policy";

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

  const currentUser = useUserStore((s) => s.currentUser);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const canCreate = hasPermission(PermissionModule.USERS, PermissionAction.CREATE);
  const canUpdate = hasPermission(PermissionModule.USERS, PermissionAction.UPDATE);
  const canRevealPassword = currentUser?.role === UserRole.SUPER_ADMIN;

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<User | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<User | null>(null);
  const [searchInput, setSearchInput] = React.useState(search);

  React.useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  async function handleSubmit(
    data: CreateUserInput | UpdateUserInput,
  ): Promise<User> {
    if (editing) {
      return updateUser(editing.id, data as UpdateUserInput);
    }
    return createUser(data as CreateUserInput);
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
  const licenseStatus = useLicenseStore((s) => s.status);
  const maxUsers = licenseStatus?.configured ? (licenseStatus.limits.maxUsers ?? -1) : -1;
  const activeUsersCount = licenseStatus?.usage.activeUsers ?? 0;
  const userCapacityReached = maxUsers >= 0 && activeUsersCount >= maxUsers;

  return (
    <div className="space-y-6">
      <PageHeader
        title="مدیریت کاربران"
        description={
          maxUsers >= 0
            ? `مدیریت کارکنان، مشاوران و نقش‌های سازمانی (${activeUsersCount} از ${maxUsers} کاربر فعال)`
            : "مدیریت کارکنان، مشاوران و نقش‌های سازمانی"
        }
        breadcrumbs={breadcrumbs}
        actions={
          canCreate ? (
            <Button
              className="w-full sm:w-auto"
              disabled={userCapacityReached}
              title={userCapacityReached ? "سقف تعداد کاربران پلن فعلی تکمیل شده است" : undefined}
              onClick={() => {
                setEditing(null);
                setFormOpen(true);
              }}
            >
              <PlusIcon className="h-4 w-4" />
              {userCapacityReached ? "تکمیل ظرفیت کاربر" : "افزودن کاربر"}
            </Button>
          ) : null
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
                canUpdate={canUpdate}
                canRevealPassword={canRevealPassword}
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
                    {canRevealPassword ? (
                      <th className="px-4 py-3 text-right font-semibold">
                        رمز عبور
                      </th>
                    ) : null}
                    <th className="px-4 py-3 text-right font-semibold">نقش</th>
                    <th className="px-4 py-3 text-right font-semibold">وضعیت</th>
                    <th className="hidden px-4 py-3 text-right font-semibold lg:table-cell">
                      تاریخ عضویت
                    </th>
                    {canUpdate ? (
                      <th className="px-4 py-3 text-center font-semibold">
                        عملیات
                      </th>
                    ) : null}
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
                      {canRevealPassword ? (
                        <td className="px-4 py-3">
                          <StaffPasswordCell
                            password={user.password}
                            revealable={user.role !== UserRole.SUPER_ADMIN}
                          />
                        </td>
                      ) : null}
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
                      {canUpdate ? (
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
                      ) : null}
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
  onSubmit: (data: CreateUserInput | UpdateUserInput) => Promise<User>;
}

function isPasswordPolicyError(message: string): boolean {
  return /رمز عبور/.test(message);
}

function StaffPasswordCell({
  password,
  revealable,
}: {
  password?: string;
  revealable: boolean;
}) {
  const [visible, setVisible] = React.useState(false);
  if (!revealable) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }
  if (!password) {
    return (
      <span className="text-xs text-muted-foreground" title="پس از تنظیم رمز جدید در ویرایش، اینجا نمایش داده می‌شود">
        ثبت‌نشده
      </span>
    );
  }
  return (
    <div className="flex items-center gap-1">
      <span className="font-mono text-xs" dir="ltr">
        {visible ? password : "••••••••"}
      </span>
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
        aria-label={visible ? "پنهان کردن رمز" : "نمایش رمز"}
        title={visible ? "پنهان کردن رمز" : "نمایش رمز"}
      >
        {visible ? (
          <EyeOffIcon className="h-3.5 w-3.5" />
        ) : (
          <EyeIcon className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

function UserCard({
  user,
  index,
  canUpdate,
  canRevealPassword,
  onEdit,
  onToggleStatus,
}: {
  user: User;
  index: number;
  canUpdate: boolean;
  canRevealPassword: boolean;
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
            {canUpdate ? (
              <div className="flex shrink-0 gap-0.5">
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-10 md:size-8"
                  onClick={onEdit}
                >
                  <PencilIcon className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className={`size-10 md:size-8 ${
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
            ) : null}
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
          {canRevealPassword ? (
            <div className="flex items-center gap-2 pt-1 text-xs">
              <span className="text-muted-foreground">رمز عبور:</span>
              <StaffPasswordCell
                password={user.password}
                revealable={user.role !== UserRole.SUPER_ADMIN}
              />
            </div>
          ) : null}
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
  const uploadUserAvatar = useUserStore((s) => s.uploadUserAvatar);
  const deleteUserAvatar = useUserStore((s) => s.deleteUserAvatar);
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [showPassword, setShowPassword] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [role, setRole] = React.useState<UR>(UserRole.CONSULTANT);
  const [department, setDepartment] = React.useState("");
  const [jobTitle, setJobTitle] = React.useState("");
  const [specialty, setSpecialty] = React.useState("");
  const [experience, setExperience] = React.useState("");
  const [languages, setLanguages] = React.useState("");
  const [rating, setRating] = React.useState("");
  const [deals, setDeals] = React.useState("");
  const [cropOpen, setCropOpen] = React.useState(false);
  const [pendingAvatar, setPendingAvatar] = React.useState<Blob | null>(null);
  const [removeAvatar, setRemoveAvatar] = React.useState(false);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [passwordPolicy, setPasswordPolicy] =
    React.useState<SecurityPolicy | null>(null);

  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;
  const canManageLanding =
    isSuperAdmin ||
    hasPermission(PermissionModule.SETTINGS, PermissionAction.UPDATE) ||
    hasPermission(PermissionModule.SETTINGS, PermissionAction.VIEW);

  const canResetPassword =
    currentUser?.role === UserRole.SUPER_ADMIN &&
    !!editing &&
    editing.role !== UserRole.SUPER_ADMIN;

  const passwordRules = React.useMemo(
    () => normalizePasswordPolicy(passwordPolicy),
    [passwordPolicy],
  );
  const passwordPlaceholder = React.useMemo(() => {
    if (editing) return "خالی بگذارید اگر تغییر نمی‌دهید";
    return passwordPolicyHint(passwordRules);
  }, [editing, passwordRules]);

  React.useEffect(() => {
    if (!open) return;
    void securityPolicyService
      .getSecurityPolicy()
      .then(setPasswordPolicy)
      .catch(() => setPasswordPolicy(null));
  }, [open]);

  /** Live or submit validation against org password policy. */
  function validatePasswordField(
    value: string,
    { allowEmpty }: { allowEmpty: boolean },
  ): string | null {
    const trimmed = value.trim();
    if (allowEmpty && !trimmed) {
      setPasswordError(null);
      return null;
    }
    const err = validatePasswordAgainstPolicy(trimmed, passwordRules);
    setPasswordError(err);
    return err;
  }

  const existingAvatarUrl =
    !removeAvatar && !pendingAvatar && editing
      ? resolveMediaUrl(editing.avatar, editing.updatedAt)
      : null;
  const avatarSrc = previewUrl ?? existingAvatarUrl;

  React.useEffect(() => {
    if (editing) {
      setName(editing.name);
      setEmail(editing.email);
      setPhone(editing.phone || "");
      setRole(editing.role);
      setDepartment(editing.department || "");
      setJobTitle(editing.jobTitle || "");
      setSpecialty(editing.specialty || "");
      setExperience(editing.experience || "");
      setLanguages((editing.languages ?? []).join("، "));
      setRating(editing.rating != null ? String(editing.rating) : "");
      setDeals(editing.deals != null ? String(editing.deals) : "");
      setPassword("");
      setPasswordError(null);
      setShowPassword(false);
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setPasswordError(null);
      setShowPassword(false);
      setRole(UserRole.CONSULTANT);
      setDepartment("");
      setJobTitle("");
      setSpecialty("");
      setExperience("");
      setLanguages("");
      setRating("");
      setDeals("");
    }
    setPendingAvatar(null);
    setRemoveAvatar(false);
    setCropOpen(false);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
  }, [editing, open]);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function parseLanguages(raw: string): string[] {
    return raw
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  async function applyAvatar(userId: string) {
    if (removeAvatar) {
      if (editing?.avatar) {
        await deleteUserAvatar(userId);
      }
      return;
    }
    if (pendingAvatar) {
      await uploadUserAvatar(userId, pendingAvatar, "avatar.webp");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    if (validatePasswordField(password, { allowEmpty: !!editing })) return;
    const langs = parseLanguages(languages);
    const ratingNum = rating.trim() === "" ? undefined : Number(rating);
    const dealsNum = deals.trim() === "" ? undefined : Number(deals);
    setSubmitting(true);
    try {
      let saved: User;
      if (editing) {
        const payload: UpdateUserInput = {
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          role,
          department: department.trim(),
          isActive: editing.isActive,
          ...(canManageLanding
            ? {
                jobTitle: jobTitle.trim(),
                specialty: specialty.trim(),
                experience: experience.trim(),
                languages: langs,
                rating: Number.isFinite(ratingNum) ? ratingNum : undefined,
                deals: Number.isFinite(dealsNum) ? dealsNum : undefined,
              }
            : {
                jobTitle: editing.jobTitle,
                specialty: editing.specialty,
                experience: editing.experience,
                languages: editing.languages,
                rating: editing.rating,
                deals: editing.deals,
              }),
        };
        const nextPassword = password.trim();
        if (nextPassword) {
          payload.password = nextPassword;
        }
        saved = await onSubmit(payload);
      } else {
        saved = await onSubmit({
          name: name.trim(),
          email: email.trim(),
          password: password.trim(),
          phone: phone.trim(),
          role,
          department: department.trim(),
          isActive: true,
          avatar: "",
          ...(canManageLanding
            ? {
                jobTitle: jobTitle.trim(),
                specialty: specialty.trim(),
                experience: experience.trim(),
                languages: langs,
                rating: Number.isFinite(ratingNum) ? ratingNum : undefined,
                deals: Number.isFinite(dealsNum) ? dealsNum : undefined,
              }
            : {}),
        } satisfies CreateUserInput);
      }

      try {
        await applyAvatar(saved.id);
      } catch {
        toast.error(
          editing
            ? "کاربر ذخیره شد اما به‌روزرسانی تصویر ناموفق بود"
            : "کاربر ایجاد شد اما آپلود تصویر ناموفق بود",
        );
        onClose();
        return;
      }

      toast.success(editing ? "کاربر به‌روزرسانی شد" : "کاربر جدید ایجاد شد");
      onClose();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "عملیات ناموفق بود";
      if (isPasswordPolicyError(message)) {
        setPasswordError(message);
      } else {
        toast.error(message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const passwordLabel = editing
    ? canResetPassword
      ? "رمز عبور جدید (اختیاری)"
      : "رمز عبور جدید (اختیاری)"
    : "رمز عبور";

  const canRemoveAvatar =
    Boolean(pendingAvatar) ||
    (!removeAvatar && Boolean(editing?.avatar));

  return (
    <>
      <ResponsiveDialog open={open} onOpenChange={(o) => !o && onClose()}>
        <ResponsiveDialogContent className="z-[70] flex max-h-[min(76vh,calc(100dvh-7.5rem))] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <ResponsiveDialogHeader className="shrink-0 border-b border-border/60 p-4 pe-12">
            <ResponsiveDialogTitle>
              {editing ? "ویرایش کاربر" : "افزودن کاربر جدید"}
            </ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          <form
            onSubmit={handleSubmit}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
              <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <Avatar className="size-16">
                  {avatarSrc ? (
                    <AvatarImage src={avatarSrc} alt={name || "آواتار"} />
                  ) : null}
                  <AvatarFallback className="text-lg">
                    {getInitials(name) || "؟"}
                  </AvatarFallback>
                </Avatar>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="secondary"
                  className="absolute -bottom-1 -left-1 rounded-full shadow-sm"
                  onClick={() => setCropOpen(true)}
                  aria-label="تغییر تصویر پروفایل"
                >
                  <CameraIcon className="size-3.5" />
                </Button>
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">تصویر پروفایل</p>
                <p className="text-xs text-muted-foreground">
                  اختیاری — برای نمایش در لیست و وبسایت
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCropOpen(true)}
                >
                  <CameraIcon className="size-3.5" />
                  {avatarSrc ? "تغییر تصویر" : "افزودن تصویر"}
                </Button>
              </div>
            </div>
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
                onChange={(e) => {
                  const next = e.target.value;
                  setPassword(next);
                  // Live: skip empty create field until submit; edit stays optional.
                  validatePasswordField(next, {
                    allowEmpty: !!editing || next.trim() === "",
                  });
                }}
                required={!editing}
                minLength={editing ? undefined : passwordRules.passwordMinLength}
                autoComplete="new-password"
                aria-invalid={!!passwordError}
                aria-describedby={
                  passwordError
                    ? "u-password-error"
                    : !editing
                      ? "u-password-hint"
                      : undefined
                }
                className={`pl-9 text-left ${
                  passwordError
                    ? "border-destructive focus-visible:ring-destructive/40"
                    : ""
                }`}
                placeholder={passwordPlaceholder}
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
            {passwordError ? (
              <p
                id="u-password-error"
                className="text-xs text-destructive"
                role="alert"
              >
                {passwordError}
              </p>
            ) : password.trim() ? (
              <p className="text-xs text-muted-foreground">
                {passwordPolicyHint(passwordRules)}
              </p>
            ) : editing && canResetPassword && editing.password ? (
              <p className="text-xs text-muted-foreground">
                رمز فعلی:{" "}
                <span className="font-mono" dir="ltr">
                  {editing.password}
                </span>
              </p>
            ) : editing && canResetPassword ? (
              <p className="text-xs text-muted-foreground">
                رمز فعلی ثبت نشده؛ برای نمایش در لیست، رمز جدید را اینجا وارد
                کنید.
              </p>
            ) : !editing ? (
              <p id="u-password-hint" className="text-xs text-muted-foreground">
                {passwordPolicyHint(passwordRules)}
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

          {canManageLanding ? (
            <div className="space-y-3 rounded-lg border border-border/60 p-3">
              <div>
                <Label>اطلاعات نمایشی لندینگ</Label>
                <p className="text-xs text-muted-foreground">
                  انتخاب نمایش در صفحهٔ اصلی از تنظیمات ← محتوای سایت ← مشاوران
                  انجام می‌شود.
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="u-job">عنوان شغلی (عمومی)</Label>
                  <Input
                    id="u-job"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="مثلاً مشاور ارشد فروش"
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="u-specialty">تخصص / منطقه</Label>
                  <Input
                    id="u-specialty"
                    value={specialty}
                    onChange={(e) => setSpecialty(e.target.value)}
                    placeholder="مثلاً مناطق شمال تهران"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="u-exp">سابقه</Label>
                  <Input
                    id="u-exp"
                    value={experience}
                    onChange={(e) => setExperience(e.target.value)}
                    placeholder="مثلاً ۱۰ سال تجربه"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="u-langs">زبان‌ها</Label>
                  <Input
                    id="u-langs"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    placeholder="فارسی، انگلیسی"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="u-rating">امتیاز (۰–۵)</Label>
                  <Input
                    id="u-rating"
                    type="number"
                    min={0}
                    max={5}
                    step={0.1}
                    dir="ltr"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="u-deals">تعداد ملک مدیریت‌شده</Label>
                  <Input
                    id="u-deals"
                    type="number"
                    min={0}
                    step={1}
                    dir="ltr"
                    value={deals}
                    onChange={(e) => setDeals(e.target.value)}
                  />
                </div>
              </div>
            </div>
          ) : null}

            </div>

            <ResponsiveDialogFooter className="m-0 sm:m-0 mx-0 mb-0 shrink-0 border-t border-border/60 bg-muted/30 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:py-3.5 flex-col-reverse gap-2 sm:flex-row sm:justify-end sm:gap-3">
              <Button
                type="button"
                variant="outline"
                className="w-full sm:w-auto"
                onClick={onClose}
              >
                انصراف
              </Button>
              <Button
                type="submit"
                className="w-full sm:w-auto"
                disabled={submitting}
              >
                {editing ? "ذخیره" : "ایجاد"}
              </Button>
            </ResponsiveDialogFooter>
          </form>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      <AvatarCropDialog
        open={cropOpen}
        onOpenChange={setCropOpen}
        canRemove={canRemoveAvatar}
        onSave={async (blob) => {
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return URL.createObjectURL(blob);
          });
          setPendingAvatar(blob);
          setRemoveAvatar(false);
        }}
        onRemove={async () => {
          setPreviewUrl((prev) => {
            if (prev) URL.revokeObjectURL(prev);
            return null;
          });
          setPendingAvatar(null);
          setRemoveAvatar(true);
        }}
      />
    </>
  );
}
