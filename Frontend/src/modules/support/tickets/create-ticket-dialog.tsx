"use client";

import * as React from "react";
import { useSupportStore } from "@/store/support-store";
import { useUserStore } from "@/store/user-store";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface CreateTicketDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateTicketDialog({
  open,
  onOpenChange,
}: CreateTicketDialogProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const createTicket = useSupportStore((s) => s.createTicket);

  const [department, setDepartment] = React.useState("technical");
  const [priority, setPriority] = React.useState<"LOW" | "MEDIUM" | "HIGH" | "URGENT">("MEDIUM");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setError("لطفاً عنوان و شرح تیکت را کامل وارد کنید.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const requesterUserId = currentUser?.id || "usr_amlak_01";
    const requesterName = currentUser?.name || "مشاور املاک";
    const requesterPhone = currentUser?.phone || "";
    const requesterEmail = currentUser?.email || "";
    const requesterOrg = currentUser?.department || "دپارتمان فروش املاک";

    try {
      await createTicket({
        requester: {
          userId: requesterUserId,
          name: requesterName,
          phone: requesterPhone,
          email: requesterEmail,
          organization: requesterOrg,
        },
        department,
        priority,
        subject: subject.trim(),
        message: message.trim(),
      });

      setSubject("");
      setMessage("");
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ثبت تیکت.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="sm:max-w-lg text-start" dir="rtl">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle className="text-base font-bold">ثبت تیکت پشتیبانی جدید</ResponsiveDialogTitle>
          <ResponsiveDialogDescription className="text-xs text-muted-foreground">
            پیام شما مستقیماً برای تیم فنی و توسعه‌دهنده کاراپردازآوند ارسال خواهد شد.
          </ResponsiveDialogDescription>
        </ResponsiveDialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Department & Priority */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs">دپارتمان مربوطه</Label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:h-9 md:text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
              >
                <option value="technical">پشتیبانی فنی و باگ‌ها</option>
                <option value="contracts">قراردادها و فایلینگ</option>
                <option value="billing">امور مالی و اشتراک</option>
                <option value="general">آموزش و مشاوره عمومی</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">اولویت</Label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "LOW" | "MEDIUM" | "HIGH" | "URGENT")}
                className="h-11 w-full rounded-md border border-input bg-background px-3 py-2 text-base md:h-9 md:text-xs focus:ring-1 focus:ring-primary focus:outline-hidden"
              >
                <option value="LOW">عادی (پاسخ طی ۲۴ ساعت)</option>
                <option value="MEDIUM">متوسط</option>
                <option value="HIGH">بالا</option>
                <option value="URGENT">فوری و حیاتی</option>
              </select>
            </div>
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <Label className="text-xs">عنوان تیکت</Label>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: مشکل در بارگذاری تصاویر ملک در فایلینگ"
              required
            />
          </div>

          {/* Message */}
          <div className="space-y-1.5">
            <Label className="text-xs">متن کامل پیام / گزارش مشکل</Label>
            <Textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="لطفاً شرح کامل مشکل و مراحل رخ دادن آن را یادداشت کنید..."
              className="leading-relaxed"
              required
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <ResponsiveDialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              انصراف
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting || !subject.trim()}>
              {isSubmitting ? "در حال ثبت..." : "ارسال تیکت به کاراپردازآوند"}
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
