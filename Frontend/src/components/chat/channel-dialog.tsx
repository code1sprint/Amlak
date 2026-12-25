"use client";

import * as React from "react";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { useChatStore } from "@/store/chat-store";
import { useUserStore } from "@/store/user-store";
import {
  createChannel,
  updateChannel,
  deleteChannel,
} from "@/services/chat-service";
import { UserRole } from "@/types";
import { USER_ROLE_LABELS } from "@/constants";
import {
  CHANNEL_ICON_LIST,
  getChannelIconComponent,
} from "@/components/chat/channel-icon";
import { cn } from "@/lib/utils";

const AVAILABLE_ROLES = [
  UserRole.SUPER_ADMIN,
  UserRole.MANAGER,
  UserRole.CONSULTANT,
  UserRole.ASSISTANT,
];

export function ChannelDialog() {
  const isOpen = useChatStore((s) => s.isChannelDialogOpen);
  const editingChannel = useChatStore((s) => s.editingChannel);
  const setOpen = useChatStore((s) => s.setChannelDialogOpen);
  const fetchConversations = useChatStore((s) => s.fetchConversations);
  const setActiveConversationId = useChatStore((s) => s.setActiveConversationId);
  const onConversationDeleted = useChatStore((s) => s.onConversationDeleted);
  const currentUser = useUserStore((s) => s.currentUser);

  const canDeleteChannel = Boolean(
    editingChannel &&
      currentUser &&
      (editingChannel.createdBy === currentUser.id ||
        currentUser.role === UserRole.SUPER_ADMIN ||
        currentUser.role === UserRole.MANAGER),
  );

  const [title, setTitle] = React.useState("");
  const [topic, setTopic] = React.useState("");
  const [selectedIcon, setSelectedIcon] = React.useState("hash");
  const [allowedRoles, setAllowedRoles] = React.useState<string[]>([
    UserRole.SUPER_ADMIN,
    UserRole.MANAGER,
    UserRole.CONSULTANT,
  ]);
  const [isReadOnly, setIsReadOnly] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(false);

  React.useEffect(() => {
    if (editingChannel) {
      setTitle(editingChannel.title || "");
      setTopic(editingChannel.topic || "");
      setSelectedIcon(editingChannel.icon || "hash");
      setAllowedRoles(
        editingChannel.allowedRoles && editingChannel.allowedRoles.length > 0
          ? editingChannel.allowedRoles
          : AVAILABLE_ROLES,
      );
      setIsReadOnly(Boolean(editingChannel.isReadOnly));
    } else {
      setTitle("");
      setTopic("");
      setSelectedIcon("hash");
      setAllowedRoles([
        UserRole.SUPER_ADMIN,
        UserRole.MANAGER,
        UserRole.CONSULTANT,
      ]);
      setIsReadOnly(false);
    }
    setConfirmDelete(false);
  }, [editingChannel, isOpen]);

  const toggleRole = (role: string) => {
    setAllowedRoles((prev) =>
      prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role],
    );
  };

  const handleDeleteChannel = async () => {
    if (!editingChannel || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteChannel(editingChannel.id);
      onConversationDeleted(editingChannel.id);
      toast.success("کانال با موفقیت حذف شد");
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "خطا در حذف کانال");
    } finally {
      setIsDeleting(false);
      setConfirmDelete(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("عنوان کانال الزامی است");
      return;
    }
    if (allowedRoles.length === 0) {
      toast.error("حداقل یک نقش مجاز انتخاب کنید");
      return;
    }

    setLoading(true);
    try {
      if (editingChannel) {
        const updated = await updateChannel(editingChannel.id, {
          title: title.trim(),
          topic: topic.trim(),
          icon: selectedIcon,
          allowedRoles,
          isReadOnly,
        });
        toast.success("کانال موضوعی با موفقیت به‌روزرسانی شد");
        useChatStore.getState().onConversationUpdated(updated);
        await fetchConversations();
        setActiveConversationId(updated.id);
      } else {
        const created = await createChannel({
          title: title.trim(),
          topic: topic.trim(),
          icon: selectedIcon,
          allowedRoles,
          isReadOnly,
        });
        toast.success("کانال موضوعی جدید ایجاد شد");
        useChatStore.getState().onConversationUpdated(created);
        await fetchConversations();
        setActiveConversationId(created.id);
      }
      setOpen(false);
    } catch (err: any) {
      toast.error(err?.message || "خطا در ذخیره کانال");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ResponsiveDialog open={isOpen} onOpenChange={(open) => setOpen(open)}>
      <ResponsiveDialogContent className="sm:max-w-[440px] text-right" dir="rtl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>
            {editingChannel ? "ویرایش کانال موضوعی" : "ایجاد کانال موضوعی جدید"}
          </ResponsiveDialogTitle>
          <ResponsiveDialogDescription>
            مدیریت دسترسی نقش‌ها و تنظیمات کانال توسط مدیر ارشد.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2 max-h-[75dvh] overflow-y-auto px-1">
          {/* Channel Icon Picker */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold">آیکون و نماد کانال</Label>
            <div className="flex items-center gap-3 p-2.5 rounded-xl border bg-muted/30">
              <div className="h-11 w-11 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                {React.createElement(getChannelIconComponent(selectedIcon), {
                  className: "h-5 w-5",
                })}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold">
                  {CHANNEL_ICON_LIST.find((i) => i.id === selectedIcon)?.label || "عمومی"}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  یک نماد شاخص از لیست زیر برای پروفایل کانال انتخاب کنید
                </p>
              </div>
            </div>

            {/* Icon Selection Grid */}
            <div className="grid grid-cols-6 gap-1.5 max-h-36 overflow-y-auto p-1.5 border rounded-xl bg-background">
              {CHANNEL_ICON_LIST.map((item) => {
                const ItemIcon = item.icon;
                const isSelected = selectedIcon === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedIcon(item.id)}
                    title={item.label}
                    className={cn(
                      "flex items-center justify-center p-2 rounded-xl transition-all aspect-square border",
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-xs scale-105"
                        : "bg-card text-muted-foreground hover:text-foreground hover:bg-muted/80 border-transparent",
                    )}
                  >
                    <ItemIcon className="h-4 w-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="channel-title">عنوان کانال</Label>
            <Input
              id="channel-title"
              placeholder="مثلاً: فایل‌های ویژه منطقه ۱ یا امور حقوقی"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="channel-topic">موضوع و توضیحات (اختیاری)</Label>
            <Textarea
              id="channel-topic"
              placeholder="هدف یا شرح فعالیت‌های این کانال..."
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div className="space-y-2 pt-1 border-t">
            <Label className="text-xs font-semibold text-muted-foreground">
              نقش‌های مجاز به مشاهده و عضویت در کانال:
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {AVAILABLE_ROLES.map((role) => (
                <label
                  key={role}
                  className="flex items-center gap-2 text-xs border rounded-lg p-2.5 cursor-pointer hover:bg-muted/50 transition-colors"
                >
                  <Checkbox
                    checked={allowedRoles.includes(role)}
                    onCheckedChange={() => toggleRole(role)}
                  />
                  <span>{USER_ROLE_LABELS[role] || role}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-3">
            <div className="space-y-0.5">
              <Label className="text-xs font-medium cursor-pointer">
                کانال فقط خواندنی (اعلان رسمی)
              </Label>
              <p className="text-[11px] text-muted-foreground">
                فقط مدیران و سازنده کانال اجازه ارسال پیام دارند.
              </p>
            </div>
            <Switch
              checked={isReadOnly}
              onCheckedChange={setIsReadOnly}
            />
          </div>

          {canDeleteChannel && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
              {!confirmDelete ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-destructive">
                      حذف کانال
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      با حذف کانال، تمام پیام‌های داخل آن نیز حذف می‌شوند.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    onClick={() => setConfirmDelete(true)}
                    disabled={loading || isDeleting}
                    className="gap-1.5 shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    حذف کانال
                  </Button>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-destructive">
                    آیا از حذف کامل این کانال و تمام پیام‌های آن مطمئن هستید؟
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setConfirmDelete(false)}
                      disabled={isDeleting}
                    >
                      انصراف
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      onClick={handleDeleteChannel}
                      disabled={isDeleting}
                    >
                      {isDeleting ? "در حال حذف..." : "بله، حذف شود"}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <ResponsiveDialogFooter className="gap-2 sm:gap-0 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading || isDeleting}
            >
              انصراف
            </Button>
            <Button type="submit" disabled={loading || isDeleting}>
              {loading
                ? "در حال ذخیره..."
                : editingChannel
                  ? "ذخیره تغییرات"
                  : "ایجاد کانال"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
