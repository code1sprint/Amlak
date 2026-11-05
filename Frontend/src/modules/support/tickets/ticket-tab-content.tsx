"use client";

import * as React from "react";
import { useSupportStore } from "@/store/support-store";
import { useUserStore } from "@/store/user-store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared";
import {
  LifeBuoyIcon,
  PlusIcon,
  MessageSquareIcon,
  RefreshCwIcon,
  AlertCircleIcon,
} from "lucide-react";
import { CreateTicketDialog } from "./create-ticket-dialog";
import { TicketConversationDialog } from "./ticket-conversation-dialog";

export function TicketTabContent() {
  const currentUser = useUserStore((s) => s.currentUser);
  const { tickets, loading, error, fetchTickets, activeTicket, setActiveTicket } =
    useSupportStore();

  const [createDialogOpen, setCreateDialogOpen] = React.useState(false);

  const userId = currentUser?.id || "usr_amlak_01";

  React.useEffect(() => {
    fetchTickets(userId);
  }, [fetchTickets, userId]);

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
        return (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
            در انتظار پاسخ
          </Badge>
        );
      case "IN_PROGRESS":
        return (
          <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20">
            در حال پیگیری
          </Badge>
        );
      case "ANSWERED":
        return <Badge className="bg-sky-600 text-white shadow-xs">پاسخ کاراپردازآوند رسید</Badge>;
      case "RESOLVED":
        return (
          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
            حل شده
          </Badge>
        );
      case "CLOSED":
        return <Badge variant="secondary" className="text-muted-foreground">بسته شده</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 pt-4">
      {/* Top Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner">
              <LifeBuoyIcon className="size-5" />
            </div>
            <div>
              <h3 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                پشتیبانی فنی و تیکتینگ کاراپردازآوند
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                در صورت بروز هرگونه اختلال، درخواست قابلیت یا راهنمایی در سامانه، تیکت خود را ثبت کنید تا مستقیماً به تیم مهندسی کاراپردازآوند ارجاع شود.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchTickets(userId)}
              disabled={loading}
              className="gap-1.5 text-xs"
            >
              <RefreshCwIcon className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              بروزرسانی
            </Button>
            <Button
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 text-xs font-bold shadow-xs"
            >
              <PlusIcon className="size-4" />
              ثبت تیکت جدید
            </Button>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/5 p-3 text-xs text-destructive">
          <AlertCircleIcon className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Ticket List */}
      {loading && tickets.length === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-border bg-card">
          <div className="flex flex-col items-center gap-2">
            <div className="size-6 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            <p className="text-xs text-muted-foreground">در حال بارگذاری تیکت‌های شما...</p>
          </div>
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={MessageSquareIcon}
          title="هیچ تیکت پشتیبانی فعالی ندارید"
          description="تاکنون تیکتی از سمت شما برای پشتیبانی کاراپردازآوند ارسال نشده است."
          action={
            <Button
              size="sm"
              onClick={() => setCreateDialogOpen(true)}
              className="gap-1.5 font-bold"
            >
              <PlusIcon className="size-4" />
              ثبت اولین تیکت
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tickets.map((t) => {
            const lastMsg = t.messages?.[t.messages.length - 1];
            return (
              <Card
                key={t.id || t._id}
                onClick={() => setActiveTicket(t)}
                className="group flex flex-col justify-between p-4 cursor-pointer border border-border/80 transition-all hover:border-primary/50 hover:shadow-md"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] font-bold text-muted-foreground">
                      {t.ticketNumber || t.id}
                    </span>
                    {getStatusBadge(t.status)}
                  </div>

                  <div>
                    <h4 className="font-bold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                      {t.subject}
                    </h4>
                    {lastMsg && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {lastMsg.senderRole === "SUPPORT_AGENT" ? "🛡️ کاراپردازآوند: " : "شما: "}
                        {lastMsg.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span>دپارتمان: {t.department || "فنی"}</span>
                  <span className="font-mono">{formatPersianDate(t.lastMessageAt || t.createdAt)}</span>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <CreateTicketDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
      />

      <TicketConversationDialog
        ticket={activeTicket}
        open={!!activeTicket}
        onOpenChange={(open) => !open && setActiveTicket(null)}
      />
    </div>
  );
}
