"use client";

import * as React from "react";
import { useSupportStore } from "@/store/support-store";
import { useUserStore } from "@/store/user-store";
import type { SupportTicket } from "@/types";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { SendIcon, CheckCircle2Icon } from "lucide-react";

interface TicketConversationDialogProps {
  ticket: SupportTicket | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TicketConversationDialog({
  ticket,
  open,
  onOpenChange,
}: TicketConversationDialogProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const { addReply, closeTicket } = useSupportStore();

  const [replyText, setReplyText] = React.useState("");
  const [isSending, setIsSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const messagesEndRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [ticket?.messages]);

  if (!ticket) return null;

  const ticketId = ticket._id || ticket.id;
  const isClosed = ticket.status === "CLOSED";
  const isResolved = ticket.status === "RESOLVED";

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !ticketId) return;

    setIsSending(true);
    setError(null);

    const userId = currentUser?.id || ticket.requester?.userId || "usr_amlak_01";
    const userName = currentUser?.name || ticket.requester?.name || "مشاور املاک";

    try {
      await addReply(ticketId, {
        userId,
        userName,
        message: replyText.trim(),
      });
      setReplyText("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ارسال پاسخ.");
    } finally {
      setIsSending(false);
    }
  };

  const handleCloseTicket = async () => {
    if (!ticketId) return;
    const userId = currentUser?.id || ticket.requester?.userId || "usr_amlak_01";
    try {
      await closeTicket(ticketId, userId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در بستن تیکت.");
    }
  };

  const formatPersianDate = (isoString?: string) => {
    if (!isoString) return "";
    try {
      const d = new Date(isoString);
      return new Intl.DateTimeFormat("fa-IR", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
    } catch {
      return isoString;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "OPEN":
        return <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">در انتظار پاسخ کاراپردازآوند</Badge>;
      case "IN_PROGRESS":
        return <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">در حال بررسی</Badge>;
      case "ANSWERED":
        return <Badge variant="default" className="bg-sky-600 text-white">پاسخ داده شد</Badge>;
      case "RESOLVED":
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">حل شده</Badge>;
      case "CLOSED":
        return <Badge variant="secondary" className="text-muted-foreground">بسته شده</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <ResponsiveDialog open={open} onOpenChange={onOpenChange}>
      <ResponsiveDialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 text-start sm:max-w-2xl" dir="rtl">
        {/* Header */}
        <ResponsiveDialogHeader className="m-0 mb-0 shrink-0 border-b border-border bg-muted/20 px-4 py-3.5 pe-12">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground">
                {ticket.ticketNumber || ticket.id}
              </span>
              {getStatusBadge(ticket.status)}
            </div>
            <span className="text-xs text-muted-foreground">
              دپارتمان: {ticket.department || "فنی"}
            </span>
          </div>
          <ResponsiveDialogTitle className="mt-1 text-sm font-bold sm:text-base">
            {ticket.subject}
          </ResponsiveDialogTitle>
        </ResponsiveDialogHeader>

        {/* Message Thread */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[50vh]">
          {ticket.messages && ticket.messages.length > 0 ? (
            ticket.messages.map((msg, index) => {
              const isSupportAgent = msg.senderRole === "SUPPORT_AGENT";
              return (
                <div
                  key={msg._id || index}
                  className={`flex flex-col gap-1 max-w-[85%] ${
                    isSupportAgent ? "ms-auto items-end" : "me-auto items-start"
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                    <span className="font-semibold text-foreground">
                      {isSupportAgent ? `🛡️ ${msg.senderName}` : msg.senderName}
                    </span>
                    <span>·</span>
                    <span className="font-mono">{formatPersianDate(msg.createdAt)}</span>
                  </div>

                  <div
                    className={`rounded-2xl p-3 text-xs leading-relaxed ${
                      isSupportAgent
                        ? "bg-primary text-primary-foreground rounded-be-xs shadow-sm"
                        : "bg-muted text-foreground border border-border/60 rounded-bs-xs"
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{msg.message}</p>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-xs text-muted-foreground text-center py-6">
              پیامی در این تیکت ثبت نشده است.
            </p>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Action / Reply Footer */}
        <div className="border-t border-border bg-background p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {error && <p className="text-xs text-destructive mb-2">{error}</p>}

          {isClosed ? (
            <div className="rounded-lg bg-muted p-3 text-center text-xs text-muted-foreground">
              🔒 این تیکت بسته شده است و امکان ارسال پاسخ جدید وجود ندارد. در صورت نیاز به پیگیری، تیکت جدید ثبت کنید.
            </div>
          ) : (
            <form onSubmit={handleSendReply} className="space-y-3">
              {isResolved && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/10 p-2 text-xs text-emerald-700 dark:text-emerald-400">
                  <span>آیا مشکل شما حل شده است؟ می‌توانید تیکت را نهایی و ببندید.</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCloseTicket}
                    className="gap-1 border-emerald-500/30 text-xs text-emerald-600 hover:bg-emerald-500/10 md:h-7"
                  >
                    <CheckCircle2Icon className="size-3.5" />
                    بستن تیکت
                  </Button>
                </div>
              )}

              <Textarea
                rows={2}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="پاسخ یا توضیحات تکمیلی خود را بنویسید..."
                className="resize-none"
              />

              <div className="flex justify-end">
                <Button
                  type="submit"
                  size="sm"
                  disabled={isSending || !replyText.trim()}
                  className="w-full gap-1.5 text-xs font-bold sm:w-auto"
                >
                  <SendIcon className="size-3.5" />
                  {isSending ? "در حال ارسال..." : "ارسال پیام به پشتیبانی"}
                </Button>
              </div>
            </form>
          )}
        </div>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
