"use client";

/**
 * AMLAK CRM — Article Detail Page
 * -------------------------------
 * Detailed educational article view with:
 * - ScrollSpy navbar highlighting active headings as user scrolls
 * - 3-stage display structure: Short explanation -> Visual illustration -> Full detailed explanations
 * - Comprehensive field breakdown from the perspective of a real estate consultant
 */

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowRightIcon,
  BadgePercentIcon,
  BookOpenIcon,
  CalendarDaysIcon,
  ClockIcon,
  HardHatIcon,
  HelpCircleIcon,
  KeyRoundIcon,
  LightbulbIcon,
  RepeatIcon,
  RulerIcon,
  Share2Icon,
  SparklesIcon,
  ThumbsUpIcon,
  UsersIcon,
} from "lucide-react";
import { toast } from "sonner";

const TAB_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  sale: BadgePercentIcon,
  rent: KeyRoundIcon,
  presale: HardHatIcon,
  participation: RulerIcon,
  special: RepeatIcon,
};

import {
  SUPPORT_ARTICLES,
  type SupportArticle,
} from "@/modules/support/articles-data";
import {
  ArticleMobileNav,
  ArticleProgressBar,
  ArticleSidebarNav,
  cleanSectionTitle,
  useArticleScrollSpy,
} from "@/modules/support/article-nav";
import { ArticleMockup } from "@/modules/support/article-mockups";
import { PropertyFieldExplorer } from "@/modules/support/property-field-explorer";
import { PageHeader, EmptyState } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function ArticleDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const article = React.useMemo<SupportArticle | undefined>(
    () => SUPPORT_ARTICLES.find((a) => a.slug === slug),
    [slug],
  );

  const [helpfulFeedback, setHelpfulFeedback] = React.useState<boolean | null>(
    null,
  );

  const [selectedTabId, setSelectedTabId] = React.useState<string>("");

  const activeTabId =
    article?.tabs?.some((t) => t.id === selectedTabId)
      ? selectedTabId
      : article?.tabs?.[0]?.id || "";

  const activeTab = React.useMemo(() => {
    if (!article?.tabs) return null;
    return article.tabs.find((t) => t.id === activeTabId) || article.tabs[0];
  }, [article, activeTabId]);

  const displayedSections = React.useMemo(() => {
    if (activeTab) return activeTab.sections;
    return article?.sections || [];
  }, [activeTab, article]);

  const navSections = React.useMemo(
    () => [
      ...displayedSections.map((s) => ({
        id: s.id,
        title: cleanSectionTitle(s.title),
      })),
      ...(slug === "properties-guide"
        ? [
            {
              id: "property-field-explorer",
              title: "🔍 دانشنامه و جستجوگر ۵۰+ فیلد ویزارد",
            },
          ]
        : []),
    ],
    [displayedSections, slug],
  );

  const { activeId, readingProgress, scrollToSection } =
    useArticleScrollSpy(navSections);

  if (!article) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="مقاله یافت نشد"
          breadcrumbs={[
            { label: "داشبورد", href: "/dashboard" },
            { label: "پشتیبانی", href: "/support" },
            { label: "دانش‌نامه" },
          ]}
        />
        <EmptyState
          icon={BookOpenIcon}
          title="مقاله مورد نظر یافت نشد"
          description="ممکن است آدرس مقاله تغییر کرده یا هنوز منتشر نشده باشد."
          action={
            <Button nativeButton={false} render={<Link href="/support" />}>
              <ArrowRightIcon className="rtl:rotate-180" />
              بازگشت به مرکز پشتیبانی
            </Button>
          }
        />
      </div>
    );
  }

  // Find next and previous articles
  const currentIndex = SUPPORT_ARTICLES.findIndex((a) => a.slug === slug);
  const prevArticle =
    currentIndex > 0 ? SUPPORT_ARTICLES[currentIndex - 1] : null;
  const nextArticle =
    currentIndex < SUPPORT_ARTICLES.length - 1
      ? SUPPORT_ARTICLES[currentIndex + 1]
      : null;

  const handleShare = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      toast.success("لینک مقاله در حافظه کپی شد");
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Reading Progress Bar */}
      <ArticleProgressBar progress={readingProgress} />

      {/* Page Header */}
      <PageHeader
        title={article.title}
        description={article.summary}
        breadcrumbs={[
          { label: "داشبورد", href: "/dashboard" },
          { label: "مرکز پشتیبانی", href: "/support" },
          { label: article.category, href: "/support" },
          { label: article.title },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleShare}
              className="gap-1.5"
            >
              <Share2Icon className="size-3.5" />
              اشتراک‌گذاری
            </Button>
            <Button
              variant="outline"
              size="sm"
              nativeButton={false}
              render={<Link href="/support" />}
              className="gap-1.5"
            >
              <ArrowRightIcon className="size-3.5 rtl:rotate-180" />
              بازگشت به پشتیبانی
            </Button>
          </div>
        }
      />

      {/* Article Meta Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/70 bg-card p-3 text-xs shadow-xs sm:rounded-2xl sm:p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Badge
            variant="outline"
            className={cn("border font-medium", article.badgeTone)}
          >
            {article.category}
          </Badge>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <ClockIcon className="size-3.5" />
            زمان مطالعه: {article.readTime}
          </span>
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <CalendarDaysIcon className="size-3.5" />
            آخرین به‌روزرسانی: {article.updatedAt}
          </span>
        </div>
        {article.targetAudience && (
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <UsersIcon className="size-3.5 text-primary" />
            <span>مخاطبان هدف: {article.targetAudience}</span>
          </div>
        )}
      </div>

      {/* Main Grid: Content + ScrollSpy Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Main Article Content (Left in LTR, Right in RTL) */}
        <article className="space-y-6 lg:col-span-8 lg:space-y-8 xl:col-span-9">
          {/* Deal Type Tabs Switcher (when article has tabs) */}
          {article.tabs && article.tabs.length > 0 && (
            <div className="space-y-3 rounded-xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/[0.04] p-3 shadow-xs sm:rounded-2xl sm:p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  دسته‌بندی بر اساس نوع معامله (انتخاب کنید):
                </span>
                <span className="text-[11px] font-mono text-muted-foreground">
                  {article.tabs.length} شاخه تخصصی کارشناسی
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {article.tabs.map((tab) => {
                  const isActive = activeTabId === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSelectedTabId(tab.id)}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition-all shadow-2xs",
                        isActive
                          ? "border-primary bg-primary text-primary-foreground shadow-sm ring-2 ring-primary/20"
                          : "border-border/80 bg-background text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                      )}
                    >
                      {(() => {
                        const TabIcon = TAB_ICONS[tab.id];
                        return TabIcon ? (
                          <TabIcon className="size-4 shrink-0" />
                        ) : (
                          <span className="text-sm">{tab.icon}</span>
                        );
                      })()}
                      <span>{tab.title}</span>
                      {tab.badge && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-normal",
                            isActive
                              ? "bg-primary-foreground/20 text-primary-foreground"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/40 pt-2.5">
                {activeTab?.description && (
                  <p className="text-xs text-muted-foreground">
                    💡 <span className="font-semibold text-foreground">{activeTab.title}: </span>
                    {activeTab.description}
                  </p>
                )}
                {slug === "properties-guide" && (
                  <button
                    type="button"
                    onClick={() => scrollToSection("property-field-explorer")}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-bold text-primary transition-colors hover:bg-primary/20"
                  >
                    <span>⚡ پرش به دانشنامه ۵۰+ فیلد ویزارد</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Mobile Horizontal ScrollSpy Bar */}
          <ArticleMobileNav
            sections={navSections}
            activeId={activeId}
            onSelectSection={scrollToSection}
            className="lg:hidden"
          />

          {/* Render All Article Sections */}
          {displayedSections.map((section, idx) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-28 space-y-5 border-b border-border/50 pb-8 last:border-b-0 last:pb-0 sm:space-y-6 sm:pb-12"
            >
              {/* 1. Section Title */}
              <div className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 font-mono text-sm font-bold text-primary sm:size-8 sm:rounded-xl">
                  {idx + 1}
                </span>
                <h2 className="text-lg font-bold leading-snug text-foreground sm:text-xl">
                  {cleanSectionTitle(section.title)}
                </h2>
              </div>

              {/* 2. Step 1: Short Explanation (توضیح کوتاه) */}
              <div className="rounded-xl border-r-4 border-r-primary border-y border-l border-primary/20 bg-primary/[0.03] p-3 text-sm font-medium leading-relaxed text-foreground shadow-2xs sm:p-4">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-primary">
                  <SparklesIcon className="size-3.5" />
                  خلاصه و کارکرد این بخش:
                </div>
                <p className="text-muted-foreground sm:text-sm">
                  {section.shortExplanation}
                </p>
              </div>

              {/* 3. Step 2: Visual Illustration / Mockup (عکس و نمای بصری) */}
              <ArticleMockup
                type={section.mockupType}
                caption={section.imageCaption}
              />

              {/* 4. Step 3: Full Detailed Explanations (توضیحات کامل زیر عکس) */}
              <div className="space-y-3.5 text-sm leading-relaxed text-foreground/90">
                {section.fullContent.map((paragraph, pIdx) => (
                  <p key={pIdx} className="text-justify leading-7">
                    {paragraph}
                  </p>
                ))}
              </div>

              {/* 5. Optional: Field by Field Breakdown Table (تشریح تک‌تک فیلدها) */}
              {section.fieldsDetail && section.fieldsDetail.length > 0 && (
                <div className="mt-5 space-y-3">
                  <h4 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <BookOpenIcon className="size-4 text-primary" />
                    جدول تشریح فیلدهای این بخش و قواعد اعتبارسنجی
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-border/80">
                    <table className="w-full text-right text-xs">
                      <thead className="border-b bg-muted/60 text-muted-foreground font-semibold">
                        <tr>
                          <th className="p-2.5 sm:p-3">عنوان فیلد</th>
                          <th className="p-2.5 sm:p-3">الزام</th>
                          <th className="p-2.5 sm:p-3">نوع و فرمت</th>
                          <th className="p-2.5 sm:p-3">کاربرد و راهنمایی برای مشاور</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/60">
                        {section.fieldsDetail.map((field) => (
                          <tr key={field.name} className="hover:bg-muted/30">
                            <td className="p-2.5 sm:p-3 font-semibold text-foreground whitespace-nowrap">
                              {field.label}
                              <span className="block font-mono text-[10px] text-muted-foreground">
                                {field.name}
                              </span>
                            </td>
                            <td className="p-2.5 sm:p-3">
                              {field.required ? (
                                <Badge variant="destructive" className="text-[10px]">
                                  الزامی
                                </Badge>
                              ) : (
                                <Badge variant="secondary" className="text-[10px]">
                                  اختیاری
                                </Badge>
                              )}
                            </td>
                            <td className="p-2.5 sm:p-3 text-muted-foreground whitespace-nowrap">
                              {field.type}
                            </td>
                            <td className="p-2.5 sm:p-3 leading-relaxed text-foreground/80 min-w-[240px] sm:min-w-[280px]">
                              {field.consultantGuide}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 6. Optional: Advisor Tips Box (نکات کلیدی برای مشاور) */}
              {section.advisorTips && section.advisorTips.length > 0 && (
                <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 text-right sm:p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-400">
                    <LightbulbIcon className="size-4 shrink-0" />
                    نکات کلیدی و راهکارهای مشاور املاک:
                  </div>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
                    {section.advisorTips.map((tip, tIdx) => (
                      <li key={tIdx} className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ))}

          {/* Interactive Property Field Explorer (For Properties Guide) */}
          {slug === "properties-guide" && (
            <div id="property-field-explorer" className="scroll-mt-28">
              <PropertyFieldExplorer />
            </div>
          )}

          {/* Feedback Section */}
          <Card className="p-4 text-center shadow-xs sm:p-6">
            <h4 className="text-sm font-bold text-foreground">
              آیا این راهنمای آموزشی برای شما مفید بود؟
            </h4>
            <p className="mt-1 text-xs text-muted-foreground">
              نظرات شما به بهبود مستمر دانش‌نامه و ابزارهای پنل کمک می‌کند.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <Button
                variant={helpfulFeedback === true ? "default" : "outline"}
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  setHelpfulFeedback(true);
                  toast.success("سپاس از بازخورد ارزشمند شما!");
                }}
              >
                <ThumbsUpIcon className="size-3.5" />
                بله، بسیار کاربردی بود
              </Button>
              <Button
                variant={helpfulFeedback === false ? "secondary" : "outline"}
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  setHelpfulFeedback(false);
                  toast.info(
                    "می‌توانید ابهامات خود را از طریق تیکت پشتیبانی ارسال کنید.",
                  );
                }}
              >
                <HelpCircleIcon className="size-3.5" />
                نیاز به توضیحات بیشتر دارم
              </Button>
            </div>
          </Card>

          {/* Next / Previous Article Navigation */}
          <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2 sm:gap-4 sm:pt-4">
            {prevArticle ? (
              <Link
                href={`/support/articles/${prevArticle.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3 sm:p-4 text-right transition-all hover:border-primary/50 hover:shadow-md"
              >
                <span className="text-[11px] font-medium text-muted-foreground">
                  ← مقاله قبلی
                </span>
                <span className="mt-1 font-semibold text-foreground group-hover:text-primary">
                  {prevArticle.title}
                </span>
              </Link>
            ) : <div />}

            {nextArticle ? (
              <Link
                href={`/support/articles/${nextArticle.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-border/80 bg-card p-3 sm:p-4 text-left transition-all hover:border-primary/50 hover:shadow-md sm:text-left"
              >
                <span className="text-[11px] font-medium text-muted-foreground">
                  مقاله بعدی →
                </span>
                <span className="mt-1 font-semibold text-foreground group-hover:text-primary">
                  {nextArticle.title}
                </span>
              </Link>
            ) : <div />}
          </div>
        </article>

        {/* Desktop Sticky ScrollSpy Sidebar (Right in LTR, Left in RTL) */}
        <div className="hidden lg:block lg:col-span-4 xl:col-span-3">
          <ArticleSidebarNav
            sections={navSections}
            activeId={activeId}
            readingProgress={readingProgress}
            onSelectSection={scrollToSection}
          />
        </div>
      </div>
    </div>
  );
}
