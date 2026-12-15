"use client";

/**
 * AMLAK CRM — Support Center & Knowledge Base
 * -------------------------------------------
 * Comprehensive help center with knowledge base articles and FAQ.
 */

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpenIcon,
  ChevronDownIcon,
  HelpCircleIcon,
  LifeBuoyIcon,
  SearchIcon,
  SparklesIcon,
} from "lucide-react";
import Link from "next/link";

import { SUPPORT_ARTICLES } from "@/modules/support/articles-data";
import { ArticleCard } from "@/modules/support/article-card";
import { TicketTabContent } from "@/modules/support/tickets/ticket-tab-content";
import {
  PageHeader,
  EmptyState,
  type Breadcrumb,
} from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";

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

const SUPPORT_TABS = [
  { value: "tickets", label: "تیکت‌های پشتیبانی کاراپردازآوند", icon: LifeBuoyIcon },
  { value: "kb", label: "دانش‌نامه و راهنمای پنل", icon: BookOpenIcon },
  { value: "faq", label: "سوالات متداول", icon: HelpCircleIcon },
] as const;

type SupportTab = (typeof SUPPORT_TABS)[number]["value"];

export default function SupportPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const tabParam = searchParams.get("tab");

  const activeTab: SupportTab =
    tabParam === "kb" || tabParam === "faq" || tabParam === "tickets"
      ? tabParam
      : "tickets";

  // Knowledge base filters
  const [articleSearch, setArticleSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("همه");

  const categories = React.useMemo(() => {
    const set = new Set<string>();
    SUPPORT_ARTICLES.forEach((a) => set.add(a.category));
    return ["همه", ...Array.from(set)];
  }, []);

  const filteredArticles = React.useMemo(() => {
    return SUPPORT_ARTICLES.filter((article) => {
      const matchCat =
        selectedCategory === "همه" || article.category === selectedCategory;
      const matchSearch =
        !articleSearch.trim() ||
        article.title.toLowerCase().includes(articleSearch.toLowerCase()) ||
        article.summary.toLowerCase().includes(articleSearch.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [selectedCategory, articleSearch]);

  const breadcrumbs: Breadcrumb[] = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "پشتیبانی" },
  ];

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      <PageHeader
        title="مرکز پشتیبانی و پایگاه دانش"
        description="راهنمای جامع پنل املاک و سوالات متداول"
        breadcrumbs={breadcrumbs}
      />

      <Tabs
        value={activeTab}
        onValueChange={(value) => {
          if (typeof value !== "string") return;
          router.replace(`/support?tab=${value}`);
        }}
        className="w-full"
      >
        <div className="min-w-0 snap-x overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch] lg:overflow-visible">
          <TabsList className="inline-flex h-auto w-max max-w-none gap-1 p-1 lg:flex lg:w-full">
            {SUPPORT_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  className="min-h-10 flex-none snap-start gap-1.5 px-3 py-2 text-xs sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
                >
                  <Icon className="size-4 shrink-0" />
                  <span className="whitespace-nowrap lg:truncate">{tab.label}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </div>

        {/* Tickets tab */}
        <TabsContent value="tickets" className="pt-4 sm:pt-6">
          <TicketTabContent />
        </TabsContent>

        {/* Knowledge base */}
        <TabsContent value="kb" className="space-y-6 pt-4 sm:pt-6">
          {/* Featured Guide Banner: Customer Management */}
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/[0.08] via-primary/[0.03] to-background p-4 sm:p-5 shadow-xs">
            <div className="relative z-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div className="flex items-start gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary shadow-inner mt-0.5">
                  <SparklesIcon className="size-5" />
                </div>
                <div className="max-w-2xl space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="border-primary/30 text-primary text-[10px] py-0 px-1.5 font-normal">
                      راهنمای ویژه مشاوران
                    </Badge>
                    <span className="text-xs font-mono text-muted-foreground">
                      ۸ دقیقه مطالعه · گام‌به‌گام با تصویر
                    </span>
                  </div>
                  <h3 className="font-heading text-sm font-semibold sm:text-base text-foreground">
                    راهنمای جامع کار با بخش مشتریان و قیف تقاضا
                  </h3>
                  <p className="text-xs leading-relaxed text-muted-foreground mt-0.5">
                    آموزش موشکافانه ثبت مشتری، درک سیستم چندنقشی، حفاظت از شماره تماس مشتریان و اتصال یک‌کلیکه به قیف فروش به همراه تشریح تمامی فیلدها از زاویه دید مشاور املاک.
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <Button
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/support/articles/customer-management" />}
                  className="w-full gap-2 text-xs font-medium shadow-xs md:w-auto"
                >
                  مطالعه مقاله مشتریان
                  <BookOpenIcon className="size-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Search and Category Filters */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full max-w-sm">
              <SearchIcon className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
              <Input
                value={articleSearch}
                onChange={(e) => setArticleSearch(e.target.value)}
                placeholder="جستجو در مقالات آموزشی…"
                className="pr-9"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs transition-colors",
                    selectedCategory === cat
                      ? "bg-primary font-bold text-primary-foreground shadow-xs"
                      : "bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Articles Grid */}
          {filteredArticles.length === 0 ? (
            <EmptyState
              icon={BookOpenIcon}
              title="مقاله‌ای یافت نشد"
              description="مقاله‌ای با این عبارت جستجو یا دسته‌بندی پیدا نشد."
              action={
                <Button
                  variant="outline"
                  onClick={() => {
                    setArticleSearch("");
                    setSelectedCategory("همه");
                  }}
                >
                  پاک کردن فیلترها
                </Button>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article) => (
                <ArticleCard
                  key={article.slug}
                  article={article}
                  featured={article.slug === "customer-management"}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq" className="space-y-3 pt-4 sm:pt-6">
          {FAQ_ITEMS.map((item, i) => (
            <FaqItem key={i} question={item.q} answer={item.a} />
          ))}
        </TabsContent>
      </Tabs>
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
