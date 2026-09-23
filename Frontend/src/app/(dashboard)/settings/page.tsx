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
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  CameraIcon,
  KeyRoundIcon,
  LaptopIcon,
  Loader2Icon,
  LogOutIcon,
  MailIcon,
  MonitorSmartphoneIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  RefreshCwIcon,
  SettingsIcon,
  ShieldCheckIcon,
  ShieldIcon,
  Trash2Icon,
  UserIcon,
  Building2Icon,
  FileTextIcon,
  MessageSquareIcon,
  MapPinIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  SETTING_CATEGORY_COLORS,
  SETTING_CATEGORY_LABELS,
  SETTING_TYPE_LABELS,
  USER_ROLE_LABELS,
  PermissionAction,
  PermissionModule,
} from "@/constants";
import { SettingType } from "@/types";
import type {
  CreateSettingInput,
  Setting,
  UpdateSettingInput,
  User,
} from "@/types";
import { useUserStore } from "@/store/user-store";
import { useSettingStore } from "@/store/setting-store";
import { usePermissionStore } from "@/store/permission-store";
import * as authService from "@/services/auth-service";
import type { AuthSession } from "@/services/auth-service";
import { ApiError } from "@/services/http-client";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { formatDate, formatRelativeTime, getInitials } from "@/utils/format";
import { resolveMediaUrl } from "@/utils/media";
import { navigateToLogin } from "@/lib/crm-url";
import { SettingForm } from "@/modules/settings/setting-form";
import { AvatarCropDialog } from "@/modules/settings/avatar-crop-dialog";
import { AgencyIdentityForm } from "@/modules/settings/agency-identity-form";
import { LandingContentForm } from "@/modules/settings/landing-content-form";
import { OrgSecurityForm } from "@/modules/settings/org-security-form";
import { SmsPanelForm } from "@/modules/settings/sms-panel-form";
import { LocationSettingsForm } from "@/modules/settings/location-settings-form";
import * as securityPolicyService from "@/services/security-policy-service";
import type { SecurityPolicy } from "@/types";
import { UserRole } from "@/types";

function describeDevice(userAgent: string): string {
  const ua = userAgent.trim();
  if (!ua) return "دستگاه ناشناس";
  const lower = ua.toLowerCase();

  let browser = "مرورگر";
  if (lower.includes("edg/")) browser = "Edge";
  else if (lower.includes("chrome") || lower.includes("crios")) browser = "Chrome";
  else if (lower.includes("firefox") || lower.includes("fxios")) browser = "Firefox";
  else if (lower.includes("safari")) browser = "Safari";

  let os = "سیستم‌عامل ناشناس";
  if (lower.includes("windows")) os = "Windows";
  else if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad") || lower.includes("ios"))
    os = "iOS";
  else if (lower.includes("mac os") || lower.includes("macintosh")) os = "macOS";
  else if (lower.includes("linux")) os = "Linux";

  return `${browser} روی ${os}`;
}

const ALL_TABS = [
  { value: "profile", label: "اطلاعات پروفایل", icon: UserIcon },
  { value: "location", label: "موقعیت مکانی", icon: MapPinIcon },
  { value: "agency", label: "هویت آژانس", icon: Building2Icon },
  { value: "landing", label: "محتوای سایت", icon: FileTextIcon },
  { value: "sms", label: "پنل پیامکی", icon: MessageSquareIcon },
  { value: "system", label: "تنظیمات سیستم", icon: SettingsIcon },
  { value: "org-security", label: "امنیت سازمانی", icon: ShieldIcon },
  { value: "security", label: "امنیت", icon: ShieldCheckIcon },
] as const;

type SettingsTab = (typeof ALL_TABS)[number]["value"];

export default function SettingsPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get("tab");
  const hasPermission = usePermissionStore((s) => s.hasPermission);
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;
  const canViewSystemSettings = hasPermission(
    PermissionModule.SETTINGS,
    PermissionAction.VIEW,
  );

  const visibleTabs = ALL_TABS.filter((tab) => {
    if (tab.value === "sms") return isSuperAdmin;
    if (
      tab.value === "system" ||
      tab.value === "agency" ||
      tab.value === "landing" ||
      tab.value === "org-security"
    ) {
      return canViewSystemSettings;
    }
    return true;
  });

  const requestedTab: SettingsTab =
    tabParam === "system" ||
    tabParam === "security" ||
    tabParam === "org-security" ||
    tabParam === "profile" ||
    tabParam === "location" ||
    tabParam === "agency" ||
    tabParam === "landing" ||
    tabParam === "sms"
      ? tabParam
      : "profile";

  const activeTab: SettingsTab =
    (requestedTab === "sms" && !isSuperAdmin) ||
    ((requestedTab === "system" ||
      requestedTab === "agency" ||
      requestedTab === "landing" ||
      requestedTab === "org-security") &&
      !canViewSystemSettings)
      ? "profile"
      : requestedTab;

  React.useEffect(() => {
    if (requestedTab === "sms" && !isSuperAdmin) {
      router.replace("/settings?tab=profile");
      return;
    }
    if (
      (requestedTab === "system" ||
        requestedTab === "agency" ||
        requestedTab === "landing" ||
        requestedTab === "org-security") &&
      !canViewSystemSettings
    ) {
      router.replace("/settings?tab=profile");
    }
  }, [requestedTab, canViewSystemSettings, isSuperAdmin, router]);

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "تنظیمات" },
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="تنظیمات"
        description="مدیریت پروفایل کاربری، هویت آژانس، محتوای سایت، پنل پیامکی، امنیت سازمانی و امنیت حساب"
        breadcrumbs={breadcrumbs}
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value !== "string") return;
          router.replace(`/settings?tab=${value}`);
        }}
        className="w-full"
      >
        <div className="min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] lg:overflow-visible">
          <TabsList className="inline-flex h-auto w-max max-w-none gap-1 p-1 lg:flex lg:w-full">
            {visibleTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="flex-none gap-1.5 px-3 py-2 text-xs sm:text-sm lg:min-w-0 lg:flex-1"
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="whitespace-nowrap lg:truncate">{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        <TabsContent value="profile" className="pt-4 sm:pt-6">
          <ProfileTab />
        </TabsContent>

        <TabsContent value="location" className="pt-4 sm:pt-6">
          <LocationSettingsForm />
        </TabsContent>

        {canViewSystemSettings ? (
          <TabsContent value="agency" className="pt-4 sm:pt-6">
            <AgencyIdentityForm />
          </TabsContent>
        ) : null}

        {canViewSystemSettings ? (
          <TabsContent value="landing" className="pt-4 sm:pt-6">
            <LandingContentForm />
          </TabsContent>
        ) : null}

        {isSuperAdmin ? (
          <TabsContent value="sms" className="pt-4 sm:pt-6">
            <SmsPanelForm />
          </TabsContent>
        ) : null}

        {canViewSystemSettings ? (
          <TabsContent value="system" className="pt-4 sm:pt-6">
            <SystemTab />
          </TabsContent>
        ) : null}

        {canViewSystemSettings ? (
          <TabsContent value="org-security" className="pt-4 sm:pt-6">
            <OrgSecurityForm />
          </TabsContent>
        ) : null}

        <TabsContent value="security" className="pt-4 sm:pt-6">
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
  const updateMe = useUserStore((s) => s.updateMe);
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
      await updateMe({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
      });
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
      className="space-y-4 rounded-xl border bg-card p-4 sm:p-6"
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

      <div className="flex justify-stretch pt-2 sm:justify-end">
        <Button type="submit" disabled={saving} className="w-full sm:w-auto">
          {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
        </Button>
      </div>
    </form>
  );
}

function ProfileHeader({ user }: { user: User }) {
  const uploadAvatar = useUserStore((s) => s.uploadAvatar);
  const deleteAvatar = useUserStore((s) => s.deleteAvatar);
  const [cropOpen, setCropOpen] = React.useState(false);
  const avatarUrl = resolveMediaUrl(user.avatar, user.updatedAt);

  return (
    <>
      <div className="flex flex-col items-start gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="relative shrink-0">
          <Avatar className="size-16">
            {avatarUrl ? (
              <AvatarImage src={avatarUrl} alt={user.name} />
            ) : null}
            <AvatarFallback className="text-lg">
              {getInitials(user.name)}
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
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="truncate text-base font-semibold sm:text-lg">
            {user.name}
          </h3>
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
          <div className="pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="w-full sm:w-auto"
              onClick={() => setCropOpen(true)}
            >
              <CameraIcon className="size-3.5" />
              تغییر آواتار
            </Button>
          </div>
        </div>
      </div>

      <AvatarCropDialog
        open={cropOpen}
        onOpenChange={setCropOpen}
        canRemove={Boolean(user.avatar)}
        onSave={async (blob) => {
          await uploadAvatar(blob, "avatar.webp");
          toast.success("آواتار به‌روزرسانی شد");
        }}
        onRemove={async () => {
          await deleteAvatar();
          toast.success("آواتار حذف شد");
        }}
      />
    </>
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
          className="w-full shrink-0 sm:w-auto"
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
        <>
          {/* Mobile / tablet card list */}
          <div className="space-y-3 md:hidden">
            {settings.map((setting, idx) => (
              <motion.div
                key={setting.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: idx * 0.02 }}
                className="rounded-xl border bg-card p-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-medium leading-snug">{setting.label}</div>
                    <div className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                      {setting.key}
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-0.5">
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
                      className="h-8 w-8 text-destructive hover:text-destructive/80"
                      onClick={() => setDeleteTarget(setting)}
                    >
                      <Trash2Icon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${SETTING_CATEGORY_COLORS[setting.category]}`}
                  >
                    {SETTING_CATEGORY_LABELS[setting.category]}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {SETTING_TYPE_LABELS[setting.type]}
                  </span>
                  {setting.isActive ? (
                    <Badge className="badge-success">فعال</Badge>
                  ) : (
                    <Badge variant="secondary">غیرفعال</Badge>
                  )}
                </div>
                <div className="mt-2 text-sm text-muted-foreground">
                  <SettingValuePreview setting={setting} />
                </div>
              </motion.div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border md:block">
            <table className="w-full min-w-[40rem] text-sm">
              <thead className="bg-muted/40">
                <tr>
                  <th className="px-4 py-3 text-right font-semibold">تنظیم</th>
                  <th className="px-4 py-3 text-right font-semibold">مقدار</th>
                  <th className="px-4 py-3 text-right font-semibold">دسته</th>
                  <th className="hidden px-4 py-3 text-right font-semibold lg:table-cell">
                    نوع
                  </th>
                  <th className="px-4 py-3 text-center font-semibold">وضعیت</th>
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
                    <td className="max-w-[12rem] px-4 py-3 text-muted-foreground">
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
                    <td className="px-4 py-3 text-center">
                      {setting.isActive ? (
                        <Badge className="badge-success">فعال</Badge>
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
                          className="h-8 w-8 text-destructive hover:text-destructive/80"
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
        </>
      )}

      <Dialog open={formOpen} onOpenChange={(o) => !o && (setFormOpen(false), setEditing(null))}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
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
  const router = useRouter();
  const currentUser = useUserStore((s) => s.currentUser);
  const updateMe = useUserStore((s) => s.updateMe);
  const logout = useUserStore((s) => s.logout);
  const logoutAll = useUserStore((s) => s.logoutAll);
  const changePassword = useUserStore((s) => s.changePassword);
  const loggingOut = useUserStore((s) => s.loggingOut);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [prefSaving, setPrefSaving] = React.useState<
    null | "twoFactor" | "emailAlerts"
  >(null);
  const [logoutConfirm, setLogoutConfirm] = React.useState<
    null | "current" | "all"
  >(null);

  const [policy, setPolicy] = React.useState<SecurityPolicy | null>(null);

  const [sessions, setSessions] = React.useState<AuthSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = React.useState(true);
  const [sessionsError, setSessionsError] = React.useState<string | null>(null);
  const [revokingId, setRevokingId] = React.useState<string | null>(null);
  const [revokeTarget, setRevokeTarget] = React.useState<AuthSession | null>(
    null,
  );

  const twoFactor = currentUser?.twoFactorEnabled ?? false;
  const emailAlerts = currentUser?.securityEmailAlerts ?? true;
  const twoFactorRequired = currentUser?.twoFactorRequired ?? false;

  React.useEffect(() => {
    void securityPolicyService
      .getSecurityPolicy()
      .then(setPolicy)
      .catch(() => setPolicy(null));
  }, []);

  const passwordHint = React.useMemo(() => {
    if (!policy) {
      return "حداقل ۸ نویسه شامل حروف و اعداد توصیه می‌شود.";
    }
    const parts = [`حداقل ${policy.passwordMinLength} نویسه`];
    if (policy.passwordRequireLetter) {
      parts.push("حرف بزرگ و کوچک انگلیسی");
    }
    if (policy.passwordRequireNumber) parts.push("عدد");
    if (policy.passwordRequireSpecial) parts.push("نویسهٔ ویژه");
    if (parts.length === 1) return parts[0];
    return `${parts[0]}؛ الزام: ${parts.slice(1).join("، ")}.`;
  }, [policy]);

  const loadSessions = React.useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const list = await authService.listSessions();
      setSessions(list);
    } catch (err) {
      setSessionsError(
        err instanceof ApiError
          ? err.message
          : "بارگذاری نشست‌ها ناموفق بود",
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("تمام فیلدها را پر کنید");
      return;
    }
    const minLen = policy?.passwordMinLength ?? 8;
    if (newPassword.length < minLen) {
      toast.error(`رمز عبور جدید باید حداقل ${minLen} نویسه باشد`);
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("رمز عبور جدید و تکرار آن یکسان نیستند");
      return;
    }
    if (currentPassword === newPassword) {
      toast.error("رمز جدید باید با رمز فعلی متفاوت باشد");
      return;
    }
    setSaving(true);
    try {
      await changePassword(currentPassword, newPassword);
      toast.success(
        "رمز عبور تغییر کرد؛ نشست‌های دیگر دستگاه‌ها خارج شدند",
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      void loadSessions();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "تغییر رمز عبور ناموفق بود",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleTwoFactor(checked: boolean) {
    setPrefSaving("twoFactor");
    try {
      await updateMe({ twoFactorEnabled: checked });
      toast.success(
        checked
          ? "ترجیح ۲FA ذخیره شد (تأیید OTP در فاز بعد فعال می‌شود)"
          : "ترجیح ۲FA غیرفعال شد",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "ذخیره ترجیح ۲FA ناموفق بود",
      );
    } finally {
      setPrefSaving(null);
    }
  }

  async function handleToggleEmailAlerts(checked: boolean) {
    setPrefSaving("emailAlerts");
    try {
      await updateMe({ securityEmailAlerts: checked });
      toast.success(
        checked
          ? "اعلان‌های امنیتی ایمیل فعال شد"
          : "اعلان‌های امنیتی ایمیل غیرفعال شد",
      );
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "ذخیره ترجیح اعلان ناموفق بود",
      );
    } finally {
      setPrefSaving(null);
    }
  }

  async function handleConfirmLogout() {
    try {
      if (logoutConfirm === "all") {
        await logoutAll();
        toast.success("از همه دستگاه‌ها خارج شدید");
      } else {
        await logout();
        toast.success("از حساب خود خارج شدید");
      }
      setLogoutConfirm(null);
      navigateToLogin(router);
    } catch {
      toast.error("خروج ناموفق بود");
    }
  }

  async function handleRevokeSession() {
    if (!revokeTarget) return;
    const target = revokeTarget;
    setRevokingId(target.id);
    try {
      await authService.revokeSession(target.id, target.isCurrent);
      setRevokeTarget(null);
      if (target.isCurrent) {
        toast.success("نشست این دستگاه باطل شد");
        navigateToLogin(router);
        return;
      }
      toast.success("نشست باطل شد");
      await loadSessions();
    } catch {
      toast.error("ابطال نشست ناموفق بود");
    } finally {
      setRevokingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-6">
      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <KeyRoundIcon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">تغییر رمز عبور</h3>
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
            <p className="text-xs text-muted-foreground">{passwordHint}</p>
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
          <div className="flex justify-stretch pt-2 sm:justify-end">
            <Button type="submit" disabled={saving} className="w-full sm:w-auto">
              {saving ? "در حال ذخیره..." : "تغییر رمز عبور"}
            </Button>
          </div>
        </form>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex items-center gap-2">
          <ShieldCheckIcon className="h-5 w-5 shrink-0 text-primary" />
          <h3 className="text-base font-semibold sm:text-lg">ترجیحات امنیتی</h3>
        </div>
        {twoFactorRequired ? (
          <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-100">
            سیاست سازمانی برای نقش شما ۲FA را الزامی کرده است. فعلاً فقط ترجیح
            ذخیره می‌شود؛ چالش OTP در فاز بعد پیاده می‌شود.
          </p>
        ) : null}
        <div className="space-y-4">
          <SecurityToggle
            title="احراز هویت دو مرحله‌ای (ترجیح)"
            description="ترجیح شما ذخیره می‌شود. تأیید کد یکبارمصرف هنوز در ورود اعمال نمی‌شود."
            checked={twoFactor}
            disabled={prefSaving === "twoFactor"}
            onCheckedChange={(v) => void handleToggleTwoFactor(v)}
          />
          <SecurityToggle
            title="اعلان‌های امنیتی ایمیل"
            description="در صورت فعال بودن سیاست سازمانی، رویدادها ثبت/ارسال می‌شوند (فعلاً لاگ سرور)."
            checked={emailAlerts}
            disabled={prefSaving === "emailAlerts"}
            onCheckedChange={(v) => void handleToggleEmailAlerts(v)}
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MonitorSmartphoneIcon className="h-5 w-5 shrink-0 text-primary" />
            <h3 className="text-base font-semibold sm:text-lg">نشست‌های فعال</h3>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={sessionsLoading}
            onClick={() => void loadSessions()}
          >
            {sessionsLoading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <RefreshCwIcon className="size-4" />
            )}
            به‌روزرسانی
          </Button>
        </div>

        <p className="mb-4 text-sm text-muted-foreground">
          دستگاه‌هایی که هم‌اکنون به حساب شما وارد هستند. می‌توانید هر نشست را
          جداگانه باطل کنید.
        </p>

        {sessionsLoading && sessions.length === 0 ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <Loader2Icon className="size-4 animate-spin" />
            در حال بارگذاری…
          </div>
        ) : sessionsError ? (
          <EmptyState
            icon={MonitorSmartphoneIcon}
            title="خطا در بارگذاری"
            description={sessionsError}
          />
        ) : sessions.length === 0 ? (
          <EmptyState
            icon={LaptopIcon}
            title="نشست فعالی نیست"
            description="هیچ نشست فعالی برای این حساب یافت نشد."
          />
        ) : (
          <ul className="space-y-3">
            {sessions.map((session) => (
              <li
                key={session.id}
                className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">
                      {describeDevice(session.userAgent)}
                    </p>
                    {session.isCurrent ? (
                      <Badge variant="secondary">این دستگاه</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground" dir="ltr">
                    {session.ip || "IP نامشخص"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    آخرین فعالیت: {formatRelativeTime(session.lastSeenAt)} ·
                    ورود: {formatDate(session.createdAt)}
                  </p>
                </div>
                <Button
                  type="button"
                  variant={session.isCurrent ? "outline" : "destructive"}
                  size="sm"
                  className="w-full shrink-0 sm:w-auto"
                  disabled={revokingId === session.id || loggingOut}
                  onClick={() => setRevokeTarget(session)}
                >
                  {revokingId === session.id ? (
                    <Loader2Icon className="size-4 animate-spin" />
                  ) : (
                    <Trash2Icon className="size-4" />
                  )}
                  {session.isCurrent ? "خروج از این دستگاه" : "ابطال"}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-4 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:flex-wrap">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            disabled={loggingOut}
            onClick={() => setLogoutConfirm("current")}
          >
            <LogOutIcon className="h-4 w-4" />
            خروج از این دستگاه
          </Button>
          <Button
            variant="destructive"
            className="w-full sm:w-auto"
            disabled={loggingOut || sessions.length === 0}
            onClick={() => setLogoutConfirm("all")}
          >
            خروج از همه دستگاه‌ها
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={logoutConfirm !== null}
        onConfirm={() => void handleConfirmLogout()}
        onCancel={() => setLogoutConfirm(null)}
        title={
          logoutConfirm === "all"
            ? "خروج از همه دستگاه‌ها"
            : "خروج از این دستگاه"
        }
        description={
          logoutConfirm === "all"
            ? "همه نشست‌های فعال این حساب باطل می‌شوند و باید دوباره وارد شوید."
            : "آیا مطمئن هستید که می‌خواهید از حساب کاربری خارج شوید؟"
        }
        confirmText={loggingOut ? "در حال خروج…" : "خروج"}
        variant="danger"
      />

      <ConfirmDialog
        open={revokeTarget !== null}
        onConfirm={() => void handleRevokeSession()}
        onCancel={() => setRevokeTarget(null)}
        title={
          revokeTarget?.isCurrent
            ? "خروج از این دستگاه"
            : "ابطال نشست"
        }
        description={
          revokeTarget?.isCurrent
            ? "نشست فعلی باطل می‌شود و باید دوباره وارد شوید."
            : `نشست «${describeDevice(revokeTarget?.userAgent ?? "")}» باطل می‌شود.`
        }
        confirmText={revokingId ? "در حال ابطال…" : "ابطال"}
        variant="danger"
      />
    </div>
  );
}

function SecurityToggle({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-sm font-medium leading-snug">{title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={onCheckedChange}
        className="mt-0.5 shrink-0"
      />
    </div>
  );
}
