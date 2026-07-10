"use client";

/**
 * AMLAK CRM — Settings Page
 * --------------------------
 * Comprehensive settings screen with three tabs:
 *   1. Profile  — current user edits their own profile (name/email/phone).
 *   2. System   — full CRUD table for application-level settings.
 *   3. Security — password change + security toggle preferences.
 *
 * Profile/Security tabs use the user store; the System tab uses the setting
 * store. All UI is RTL Persian.
 */

import * as React from "react";
import { motion } from "framer-motion";
import {
  KeyRoundIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  SettingsIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UserIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  SETTING_CATEGORY_COLORS,
  SETTING_CATEGORY_LABELS,
  SETTING_TYPE_LABELS,
  USER_ROLE_LABELS,
} from "@/constants";
import { SettingType } from "@/types";
import type {
  CreateSettingInput,
  Setting,
  UpdateSettingInput,
  UpdateUserInput,
  User,
} from "@/types";
import { useUserStore } from "@/store/user-store";
import { useSettingStore } from "@/store/setting-store";
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchBar,
  type Breadcrumb,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { formatDate, getInitials } from "@/utils/format";
import { SettingForm } from "@/modules/settings/setting-form";

const TABS = [
  { value: "profile", label: "اطلاعات پروفایل", icon: UserIcon },
  { value: "system", label: "تنظیمات سیستم", icon: SettingsIcon },
  { value: "security", label: "امنیت", icon: ShieldCheckIcon },
] as const;

export default function SettingsPage() {
  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "تنظیمات" },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="تنظیمات"
        description="مدیریت پروفایل کاربری، تنظیمات سیستم و امنیت حساب"
        breadcrumbs={breadcrumbs}
      />

      <Tabs defaultValue="profile">
        <TabsList>
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <TabsTrigger key={tab.value} value={tab.value}>
                <Icon className="h-4 w-4" />
                {tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <TabsContent value="profile" className="pt-6">
          <ProfileTab />
        </TabsContent>

        <TabsContent value="system" className="pt-6">
          <SystemTab />
        </TabsContent>

        <TabsContent value="security" className="pt-6">
          <SecurityTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ============================================================================
 * 1) Profile tab
 * ========================================================================== */

function ProfileTab() {
  const currentUser = useUserStore((s) => s.currentUser);

  if (!currentUser) {
    return (
      <EmptyState
        icon={UserIcon}
        title="کاربری وارد نشده است"
        description="برای مشاهده و ویرایش پروفایل، ابتدا وارد شوید."
      />
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ProfileHeader user={currentUser} />
      {/* Keyed by id so the form re-initialises when the user changes. */}
      <ProfileForm key={currentUser.id} user={currentUser} />
    </div>
  );
}

interface ProfileFormProps {
  user: User;
}

function ProfileForm({ user }: ProfileFormProps) {
  const updateUser = useUserStore((s) => s.updateUser);
  const [name, setName] = React.useState(user.name);
  const [email, setEmail] = React.useState(user.email);
  const [phone, setPhone] = React.useState(user.phone ?? "");
  const [saving, setSaving] = React.useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      toast.error("نام و ایمیل الزامی هستند");
      return;
    }
    setSaving(true);
    try {
      await updateUser(user.id, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      } satisfies UpdateUserInput);
      toast.success("پروفایل به‌روزرسانی شد");
    } catch {
      toast.error("به‌روزرسانی پروفایل ناموفق بود");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-4 rounded-xl border bg-card p-6"
    >
      <div className="space-y-2">
        <Label htmlFor="p-name">نام و نام خانوادگی</Label>
        <div className="relative">
          <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="p-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="p-email">ایمیل</Label>
        <div className="relative">
          <MailIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="p-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="pl-9"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="p-phone">تلفن همراه</Label>
        <div className="relative">
          <PhoneIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="p-phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <Button type="submit" disabled={saving}>
          {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </Button>
      </div>
    </form>
  );
}

function ProfileHeader({ user }: { user: User }) {
  return (
    <div className="flex items-center gap-4 rounded-xl border bg-card p-6">
      <Avatar className="size-16">
        <AvatarFallback className="text-lg">
          {getInitials(user.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 space-y-1">
        <h3 className="truncate text-lg font-semibold">{user.name}</h3>
        <p className="truncate text-sm text-muted-foreground">{user.email}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge variant="secondary">{USER_ROLE_LABELS[user.role]}</Badge>
          {user.department ? (
            <span className="text-xs text-muted-foreground">
              {user.department}
            </span>
          ) : null}
          <span className="text-xs text-muted-foreground">
            عضو از {formatDate(user.createdAt)}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2) System settings tab (CRUD table)
 * ========================================================================== */

function SystemTab() {
  const {
    settings,
    loading,
    search,
    setSearch,
    fetchSettings,
    createSetting,
    updateSetting,
    deleteSetting,
  } = useSettingStore();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Setting | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<Setting | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  async function handleSubmit(data: CreateSettingInput) {
    setSubmitting(true);
    try {
      if (editing) {
        await updateSetting(editing.id, data as UpdateSettingInput);
        toast.success("تنظیم به‌روزرسانی شد");
      } else {
        await createSetting(data);
        toast.success("تنظیم جدید ایجاد شد");
      }
      setFormOpen(false);
      setEditing(null);
    } catch {
      toast.error("عملیات ناموفق بود");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteSetting(deleteTarget.id);
      toast.success("تنظیم حذف شد");
      setDeleteTarget(null);
    } catch {
      toast.error("حذف ناموفق بود");
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="w-full max-w-md">
          <SearchBar
            value={search}
            onChange={setSearch}
            onDebouncedChange={setSearch}
            placeholder="جستجوی تنظیم..."
          />
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <PlusIcon className="h-4 w-4" />
          افزودن تنظیم
        </Button>
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-16 animate-pulse rounded-lg bg-muted/50"
            />
          ))}
        </div>
      ) : settings.length === 0 ? (
        <EmptyState
          icon={SettingsIcon}
          title="تنظیمی یافت نشد"
          description="تنظیم جدیدی اضافه کنید یا فیلترها را تغییر دهید."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/40">
              <tr>
                <th className="px-4 py-3 text-right font-semibold">تنظیم</th>
                <th className="hidden px-4 py-3 text-right font-semibold md:table-cell">
                  مقدار
                </th>
                <th className="px-4 py-3 text-right font-semibold">دسته</th>
                <th className="hidden px-4 py-3 text-right font-semibold lg:table-cell">
                  نوع
                </th>
                <th className="hidden px-4 py-3 text-center font-semibold sm:table-cell">
                  وضعیت
                </th>
                <th className="px-4 py-3 text-center font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {settings.map((setting, idx) => (
                <motion.tr
                  key={setting.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: idx * 0.02 }}
                  className="border-t hover:bg-muted/30"
                >
                  <td className="px-4 py-3">
                    <div className="font-medium">{setting.label}</div>
                    <div className="font-mono text-xs text-muted-foreground">
                      {setting.key}
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                    <SettingValuePreview setting={setting} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${SETTING_CATEGORY_COLORS[setting.category]}`}
                    >
                      {SETTING_CATEGORY_LABELS[setting.category]}
                    </span>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">
                    {SETTING_TYPE_LABELS[setting.type]}
                  </td>
                  <td className="hidden px-4 py-3 text-center sm:table-cell">
                    {setting.isActive ? (
                      <Badge className="bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300">
                        فعال
                      </Badge>
                    ) : (
                      <Badge variant="secondary">غیرفعال</Badge>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => {
                          setEditing(setting);
                          setFormOpen(true);
                        }}
                      >
                        <PencilIcon className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:text-red-600"
                        onClick={() => setDeleteTarget(setting)}
                      >
                        <Trash2Icon className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={(o) => !o && (setFormOpen(false), setEditing(null))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "ویرایش تنظیم" : "افزودن تنظیم جدید"}
            </DialogTitle>
          </DialogHeader>
          <SettingForm
            setting={editing ?? undefined}
            onSubmit={handleSubmit}
            onCancel={() => {
              setFormOpen(false);
              setEditing(null);
            }}
            loading={submitting}
          />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        title="حذف تنظیم"
        description={`آیا از حذف «${deleteTarget?.label}» مطمئن هستید؟`}
        confirmText="حذف"
        variant="danger"
      />
    </div>
  );
}

/** Render a setting's value according to its type. */
function SettingValuePreview({ setting }: { setting: Setting }) {
  if (setting.type === SettingType.BOOLEAN) {
    return setting.value === "true" ? "بله" : "خیر";
  }
  if (setting.type === SettingType.COLOR) {
    return (
      <span className="inline-flex items-center gap-2">
        <span
          className="inline-block h-4 w-4 rounded-full border"
          style={{ backgroundColor: setting.value }}
        />
        <span className="font-mono text-xs">{setting.value}</span>
      </span>
    );
  }
  const display =
    setting.value.length > 40 ? `${setting.value.slice(0, 40)}…` : setting.value;
  return <span className="truncate">{display || "—"}</span>;
}

/* ============================================================================
 * 3) Security tab
 * ========================================================================== */

function SecurityTab() {
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  const [twoFactor, setTwoFactor] = React.useState(false);
  const [emailAlerts, setEmailAlerts] = React.useState(true);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("تمام فیلدها را پر کنید");
      return;
    }
    if (newPassword.length < 8) {
      toast.error("رمز عبور جدید باید حداقل ۸ نویسه باشد");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("رمز عبور جدید و تکرار آن یکسان نیستند");
      return;
    }
    setSaving(true);
    try {
      // Simulated: in a real backend the password would be validated server-side.
      await new Promise((resolve) => setTimeout(resolve, 400));
      toast.success("رمز عبور با موفقیت تغییر کرد");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      toast.error("تغییر رمز عبور ناموفق بود");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleTwoFactor(checked: boolean) {
    setTwoFactor(checked);
    toast.success(
      checked
        ? "احراز هویت دو مرحله‌ای فعال شد"
        : "احراز هویت دو مرحله‌ای غیرفعال شد",
    );
  }

  async function handleToggleEmailAlerts(checked: boolean) {
    setEmailAlerts(checked);
    toast.success(
      checked ? "اعلان‌های امنیتی ایمیل فعال شد" : "اعلان‌های امنیتی ایمیل غیرفعال شد",
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <KeyRoundIcon className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">تغییر رمز عبور</h3>
        </div>
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cur-pw">رمز عبور فعلی</Label>
            <Input
              id="cur-pw"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="new-pw">رمز عبور جدید</Label>
            <Input
              id="new-pw"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
            />
            <p className="text-xs text-muted-foreground">
              حداقل ۸ نویسه شامل حروف و اعداد توصیه می‌شود.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm-pw">تکرار رمز عبور جدید</Label>
            <Input
              id="confirm-pw"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
            />
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={saving}>
              {saving ? "در حال ذخیره..." : "تغییر رمز عبور"}
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border bg-card p-6">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheckIcon className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">ترجیحات امنیتی</h3>
        </div>
        <div className="space-y-4">
          <SecurityToggle
            title="احراز هویت دو مرحله‌ای"
            description="برای ورود، علاوه بر رمز عبور یک کد یکبارمصرف نیز الزامی می‌شود."
            checked={twoFactor}
            onCheckedChange={handleToggleTwoFactor}
          />
          <SecurityToggle
            title="اعلان‌های امنیتی ایمیل"
            description="هنگام ورود به حساب یا تغییر اطلاعات حساس، ایمیلی دریافت کنید."
            checked={emailAlerts}
            onCheckedChange={handleToggleEmailAlerts}
          />
        </div>
      </div>
    </div>
  );
}

function SecurityToggle({
  title,
  description,
  checked,
  onCheckedChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <div className="space-y-0.5">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
