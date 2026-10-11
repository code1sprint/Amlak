"use client";

/**
 * AMLAK CRM — Support Center
 * --------------------------
 * Help center with knowledge base, FAQ, documentation/video placeholders,
 * and a support ticket system (create, list, detail, status management).
 */

import * as React from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  ChevronDownIcon,
  HelpCircleIcon,
  LifeBuoyIcon,
  PlusIcon,
  PlayCircleIcon,
  SendIcon,
  TicketIcon,
} from "lucide-react";
import { toast } from "sonner";

import {
  TICKET_PRIORITY_COLORS,
  TICKET_PRIORITY_LABELS,
  TICKET_STATUS_COLORS,
  TICKET_STATUS_LABELS,
  TicketPriority,
  TicketStatus,
} from "@/constants";
import type { SupportTicket } from "@/types";
import { useSupportStore } from "@/store/support-store";
import {
  PageHeader,
  EmptyState,
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
  type Breadcrumb,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SelectField } from "@/components/ui/select-field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/format";

const KB_ARTICLES = [
  { id: 1, title: "شروع کار با CRM املاک", category: "راهنمای شروع", icon: "🚀" },
  { id: 2, title: "نحوه افزودن و مدیریت مشتریان", category: "مشتریان", icon: "👥" },
  { id: 3, title: "ثبت و جستجوی املاک", category: "املاک", icon: "🏠" },
  { id: 4, title: "پیگیری و یادآوری فعالیت‌ها", category: "پیگیری", icon: "🔔" },
  { id: 5, title: "گزارش‌گیری و خروجی داده‌ها", category: "گزارش‌ها", icon: "📊" },
  { id: 6, title: "مدیریت مجوزها و کاربران", category: "تنظیمات", icon: "🔐" },
];

const FAQ_ITEMS = [
  {
    q: "چگونه مشتری جدید اضافه کنم؟",
    a: "از منوی مشتریان، روی دکمه «افزودن مشتری» کلیک کنید و فرم مربوطه را پر کنید. تمام فیلدهای ضروری با اعتبارسنجی همراه هستند.",
  },
  {
    q: "آیا می‌توانم فیلترهای جستجو را ذخیره کنم؟",
    a: "بله. در صفحه جستجوی هوشمند، پس از تنظیم فیلترها روی «ذخیره فیلتر» کلیک کنید تا برای استفاده بعدی ذخیره شود.",
  },
  {
    q: "چگونه مجوز یک نقش را تغییر دهم؟",
    a: "به بخش «مجوزها» بروید، نقش مورد نظر را انتخاب کنید و با استفاده از کلیدهای روی ماتریس، مجوزها را فعال یا غیرفعال کنید.",
  },
  {
    q: "آیا داده‌ها در این نسخه ذخیره می‌شوند؟",
    a: "این نسخه نمونه از داده‌های JSON استفاده می‌کند. تغییرات در حین جلسه فعال باقی می‌مانند اما پس از بارگذاری مجدد بازنشانی می‌شوند.",
  },
];

const VIDEOS = [
  { id: 1, title: "آموزش جامع داشبورد", duration: "۸:۲۰" },
  { id: 2, title: "مدیریت املاک و مشتریان", duration: "۱۲:۴۵" },
  { id: 3, title: "گزارش‌گیری پیشرفته", duration: "۶:۳۰" },
];

export default function SupportPage() {
  const { tickets, loading, fetchTickets, createTicket, updateStatus } =
    useSupportStore();

  const [createOpen, setCreateOpen] = React.useState(false);
  const [selectedTicket, setSelectedTicket] = React.useState<SupportTicket | null>(null);

  React.useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "پشتیبانی" },
  ];

  return (
    <div className="space-y-6 p-4 md:p-6">
      <PageHeader
        title="مرکز پشتیبانی"
        description="راهنما، سوالات متداول، آموزش‌ها و تیکت‌های پشتیبانی"
        breadcrumbs={breadcrumbs}
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <PlusIcon className="h-4 w-4" />
            تیکت جدید
          </Button>
        }
      />

      <Tabs defaultValue="tickets">
        <TabsList className="flex-wrap">
          <TabsTrigger value="tickets" className="gap-1.5">
            <TicketIcon className="h-4 w-4" /> تیکت‌ها
          </TabsTrigger>
          <TabsTrigger value="kb" className="gap-1.5">
            <BookOpenIcon className="h-4 w-4" /> دانش‌نامه
          </TabsTrigger>
          <TabsTrigger value="faq" className="gap-1.5">
            <HelpCircleIcon className="h-4 w-4" /> سوالات متداول
          </TabsTrigger>
          <TabsTrigger value="videos" className="gap-1.5">
            <PlayCircleIcon className="h-4 w-4" /> آموزش‌ها
          </TabsTrigger>
        </TabsList>

        {/* Tickets */}
        <TabsContent value="tickets" className="space-y-4 pt-4">
          {loading ? (
            <div className="space-y-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-lg bg-muted/50" />
              ))}
            </div>
          ) : tickets.length === 0 ? (
            <EmptyState
              icon={TicketIcon}
              title="تیکتی وجود ندارد"
              description="اولین تیکت پشتیبانی خود را ایجاد کنید."
            />
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {tickets.map((ticket, idx) => (
                  <motion.div
                    key={ticket.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04 }}
                  >
                    <Card
                      className="cursor-pointer p-4 transition-shadow hover:shadow-md"
                      onClick={() => setSelectedTicket(ticket)}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-muted-foreground">
                              #{ticket.id}
                            </span>
                            <span className={cn("rounded-full px-2 py-0.5 text-xs", TICKET_PRIORITY_COLORS[ticket.priority])}>
                              {TICKET_PRIORITY_LABELS[ticket.priority]}
                            </span>
                          </div>
                          <h3 className="mt-1 font-semibold">{ticket.subject}</h3>
                          <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">
                            {ticket.description}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1.5">
                          <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-medium", TICKET_STATUS_COLORS[ticket.status])}>
                            {TICKET_STATUS_LABELS[ticket.status]}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {formatDate(ticket.createdAt)}
                          </span>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>

        {/* Knowledge base */}
        <TabsContent value="kb" className="pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {KB_ARTICLES.map((article, idx) => (
              <motion.div
                key={article.id}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card className="h-full cursor-pointer p-5 transition-shadow hover:shadow-md">
                  <div className="mb-3 text-3xl">{article.icon}</div>
                  <Badge variant="secondary" className="mb-2 text-xs">{article.category}</Badge>
                  <h3 className="font-semibold leading-tight">{article.title}</h3>
                  <p className="mt-2 text-xs text-muted-foreground">مطالعه مقاله ←</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq" className="space-y-3 pt-4">
          {FAQ_ITEMS.map((item, i) => (
            <FaqItem key={i} question={item.q} answer={item.a} />
          ))}
        </TabsContent>

        {/* Videos */}
        <TabsContent value="videos" className="pt-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {VIDEOS.map((video, idx) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.06 }}
              >
                <Card className="overflow-hidden">
                  <button
                    onClick={() => toast.info("پخش ویدیو شبیه‌سازی شد")}
                    className="flex h-40 w-full items-center justify-center bg-gradient-to-br from-primary/20 to-primary/5"
                  >
                    <PlayCircleIcon className="h-12 w-12 text-primary/60" />
                  </button>
                  <div className="p-4">
                    <h3 className="font-semibold">{video.title}</h3>
                    <p className="text-xs text-muted-foreground">مدت: {video.duration}</p>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      {/* Create ticket dialog */}
      <CreateTicketDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSubmit={async (data) => {
          await createTicket(data);
          toast.success("تیکت ایجاد شد");
          setCreateOpen(false);
        }}
      />

      {/* Ticket detail dialog */}
      <ResponsiveDialog open={!!selectedTicket} onOpenChange={(o) => !o && setSelectedTicket(null)}>
        <ResponsiveDialogContent className="sm:max-w-lg">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>جزئیات تیکت</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>
          {selectedTicket && (
            <div className="space-y-4">
              <div>
                <div className="font-mono text-xs text-muted-foreground">#{selectedTicket.id}</div>
                <h3 className="text-lg font-semibold">{selectedTicket.subject}</h3>
              </div>
              <div className="flex flex-wrap gap-2">
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs", TICKET_STATUS_COLORS[selectedTicket.status])}>
                  {TICKET_STATUS_LABELS[selectedTicket.status]}
                </span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs", TICKET_PRIORITY_COLORS[selectedTicket.priority])}>
                  {TICKET_PRIORITY_LABELS[selectedTicket.priority]}
                </span>
                <Badge variant="secondary" className="text-xs">{selectedTicket.category}</Badge>
              </div>
              <p className="rounded-lg bg-muted/50 p-3 text-sm">{selectedTicket.description}</p>
              <div className="text-xs text-muted-foreground">
                ایجاد شده: {formatDate(selectedTicket.createdAt)}
              </div>
              <div className="space-y-2">
                <Label>تغییر وضعیت</Label>
                <div className="flex flex-wrap gap-2">
                  {Object.values(TicketStatus).map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={selectedTicket.status === s ? "default" : "outline"}
                      onClick={async () => {
                        await updateStatus(selectedTicket.id, s);
                        setSelectedTicket({ ...selectedTicket, status: s });
                        toast.success("وضعیت به‌روزرسانی شد");
                      }}
                    >
                      {TICKET_STATUS_LABELS[s]}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Card className="overflow-hidden">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between p-4 text-right"
      >
        <span className="font-medium">{question}</span>
        <ChevronDownIcon
          className={cn("h-5 w-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <p className="px-4 pb-4 text-sm text-muted-foreground">{answer}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

function CreateTicketDialog({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: {
    subject: string;
    description: string;
    priority: TicketPriority;
    category: string;
    createdBy: string;
  }) => Promise<void>;
}) {
  const [subject, setSubject] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [priority, setPriority] = React.useState<TicketPriority>(TicketPriority.MEDIUM);
  const [category, setCategory] = React.useState("سوال عمومی");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    onSubmit({
      subject: subject.trim(),
      description: description.trim(),
      priority,
      category,
      createdBy: "u-002",
    });
    setSubject("");
    setDescription("");
    setPriority(TicketPriority.MEDIUM);
  }

  return (
    <ResponsiveDialog open={open} onOpenChange={(o) => !o && onClose()}>
      <ResponsiveDialogContent className="sm:max-w-md">
        <ResponsiveDialogHeader>
          <ResponsiveDialogTitle>تیکت پشتیبانی جدید</ResponsiveDialogTitle>
        </ResponsiveDialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="t-subject">موضوع</Label>
            <Input
              id="t-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="t-desc">توضیحات</Label>
            <Textarea
              id="t-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="t-priority">اولویت</Label>
              <SelectField
                id="t-priority"
                value={priority}
                onValueChange={(v) => setPriority(v as TicketPriority)}
                triggerClassName="h-9"
                options={Object.values(TicketPriority).map((p) => ({
                  value: p,
                  label: TICKET_PRIORITY_LABELS[p],
                }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="t-cat">دسته</Label>
              <SelectField
                id="t-cat"
                value={category}
                onValueChange={setCategory}
                triggerClassName="h-9"
                options={[
                  { value: "سوال عمومی", label: "سوال عمومی" },
                  { value: "خطای فنی", label: "خطای فنی" },
                  { value: "درخواست ویژگی", label: "درخواست ویژگی" },
                  { value: "دسترسی و مجوز", label: "دسترسی و مجوز" },
                ]}
              />
            </div>
          </div>
          <ResponsiveDialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>انصراف</Button>
            <Button type="submit">
              <SendIcon className="h-4 w-4" /> ارسال تیکت
            </Button>
          </ResponsiveDialogFooter>
        </form>
      </ResponsiveDialogContent>
    </ResponsiveDialog>
  );
}
