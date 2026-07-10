"use client";

/**
 * AMLAK CRM — Users Page
 * ----------------------
 * Staff management with a DataTable (create/edit/delete) using the user store.
 */

import * as React from "react";
import { motion } from "framer-motion";
import {
  MailIcon,
  PencilIcon,
  PhoneIcon,
  PlusIcon,
  Trash2Icon,
  UserCogIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  USER_ROLE_LABELS,
  UserRole,
} from "@/constants";
import type { CreateUserInput, UpdateUserInput, User, UserRole as UR } from "@/types";
import { useUserStore } from "@/store/user-store";
import {
  ConfirmDialog,
  DataTable,
  EmptyState,
  PageHeader,
  SearchBar,
  type Breadcrumb,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SelectField } from "@/components/ui/select-field";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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

const ROLE_COLORS: Record<UserRole, string> = {
  [UserRole.SUPER_ADMIN]: "bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300",
  [UserRole.MANAGER]: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  [UserRole.CONSULTANT]: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  [UserRole.ASSISTANT]: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
};

export default function UsersPage() {
  const {
    users,
    loading,
    search,
    fetchUsers,
    setSearch,
    createUser,
    updateUser,
    deleteUser,
  } = useUserStore();

  const [formOpen, setFormOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<User | null>(null);

  React.useEffect(() => {
    fetchUsers();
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

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await deleteUser(deleteTarget.id);
      toast.success("کاربر حذف شد");
      setDeleteTarget(null);
    } catch {
      toast.error("حذف ناموفق بود");
    }
  }

  const filtered = React.useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(term) ||
        u.email.toLowerCase().includes(term),
    );
  }, [users, search]);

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
          value={search}
          onChange={setSearch}
          onDebouncedChange={setSearch}
          placeholder="جستجوی کاربر..."
        />
      </div>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-muted/50" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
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
                <th className="hidden px-4 py-3 text-right font-semibold md:table-cell">تماس</th>
                <th className="px-4 py-3 text-right font-semibold">نقش</th>
                <th className="hidden px-4 py-3 text-right font-semibold lg:table-cell">تاریخ عضویت</th>
                <th className="px-4 py-3 text-center font-semibold">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user, idx) => (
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
                        <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{user.name}</div>
                        <div className="text-xs text-muted-foreground">{user.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">
                    {user.phone || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${ROLE_COLORS[user.role]}`}>
                      {USER_ROLE_LABELS[user.role]}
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
                        className="h-8 w-8 text-red-500 hover:text-red-600"
                        onClick={() => setDeleteTarget(user)}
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

      {/* User form dialog */}
      <UserFormDialog
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />

      {/* Delete confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
        title="حذف کاربر"
        description={`آیا از حذف «${deleteTarget?.name}» مطمئن هستید؟`}
        confirmText="حذف"
        variant="danger"
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

interface FormProps {
  open: boolean;
  editing: User | null;
  onClose: () => void;
  onSubmit: (data: CreateUserInput | UpdateUserInput) => void;
}

function UserFormDialog({ open, editing, onClose, onSubmit }: FormProps) {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<UR>(UserRole.CONSULTANT);
  const [department, setDepartment] = React.useState("");

  React.useEffect(() => {
    if (editing) {
      setName(editing.name);
      setEmail(editing.email);
      setPhone(editing.phone || "");
      setRole(editing.role);
      setDepartment(editing.department || "");
    } else {
      setName("");
      setEmail("");
      setPhone("");
      setRole(UserRole.CONSULTANT);
      setDepartment("");
    }
  }, [editing, open]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    onSubmit({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      role,
      department: department.trim(),
      isActive: true,
      avatar: editing?.avatar ?? "",
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editing ? "ویرایش کاربر" : "افزودن کاربر جدید"}</DialogTitle>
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
