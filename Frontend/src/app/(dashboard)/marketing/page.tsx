"use client";

import * as React from "react";
import {
  CreditCard,
  Layers,
  Megaphone,
  Radio,
  RefreshCw,
  Send,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";

import { UserRole } from "@/types";
import type { MarketingStats } from "@/types";
import { useUserStore } from "@/store/user-store";
import {
  getMarketingStats,
  getSMSCredit,
} from "@/services/marketing-service";
import { PageHeader } from "@/components/shared";
import { MetricCard } from "@/components/shared/metric-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

import { BulkSendTab } from "@/modules/marketing/bulk-send-tab";
import { LikeToLikeTab } from "@/modules/marketing/like-to-like-tab";
import { CampaignHistoryTab } from "@/modules/marketing/campaign-history-tab";
import { TemplateManagerTab } from "@/modules/marketing/template-manager-tab";
import { SMSSettingsTab } from "@/modules/marketing/sms-settings-tab";

export default function MarketingPage() {
  const currentUser = useUserStore((s) => s.currentUser);
  const isSuperAdmin = currentUser?.role === UserRole.SUPER_ADMIN;

  const [activeTab, setActiveTab] = React.useState("bulk");
  const [stats, setStats] = React.useState<MarketingStats | null>(null);
  const [loadingStats, setLoadingStats] = React.useState(true);
  const [refreshingCredit, setRefreshingCredit] = React.useState(false);

  const fetchStats = React.useCallback(async () => {
    try {
      const data = await getMarketingStats();
      setStats(data);
    } catch (err) {
      console.error("Error fetching marketing stats:", err);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  React.useEffect(() => {
    void fetchStats();
  }, [fetchStats]);

  async function handleRefreshCredit() {
    setRefreshingCredit(true);
    try {
      const res = await getSMSCredit();
      setStats((prev) => (prev ? { ...prev, credit: res.credit } : null));
      toast.success("اعتبار پیامک با موفقیت به‌روزرسانی شد");
    } catch (err: any) {
      toast.error(err?.message || "خطا در دریافت اعتبار");
    } finally {
      setRefreshingCredit(false);
    }
  }

  const breadcrumbs = [
    { label: "داشبورد", href: "/dashboard" },
    { label: "مارکتینگ" },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <PageHeader
        title="مارکتینگ و پیامک"
        description="مدیریت کمپین‌های پیامکی، ارسال گروهی و اختصاصی، قالب‌ها و وضعیت تحویل"
        breadcrumbs={breadcrumbs}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshCredit}
              disabled={refreshingCredit}
              className="flex items-center gap-1.5 text-xs"
            >
              <RefreshCw className={refreshingCredit ? "size-3.5 animate-spin" : "size-3.5"} />
              تازه‌سازی اعتبار
            </Button>
          </div>
        }
      />

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard
          title="کل کمپین‌ها"
          value={stats?.totalCampaigns ?? 0}
          icon={Megaphone}
          color="default"
        />
        <MetricCard
          title="پیامک‌های ارسال‌شده"
          value={stats?.totalSent ?? 0}
          icon={Send}
          color="blue"
        />
        <MetricCard
          title="پیامک‌های تحویل‌شده"
          value={stats?.totalDelivered ?? 0}
          icon={ShieldCheck}
          color="green"
        />
        <MetricCard
          title="پیامک‌های ناموفق"
          value={stats?.totalFailed ?? 0}
          icon={Layers}
          color="red"
        />
        <MetricCard
          title="اعتبار باقیمانده (ریال)"
          value={stats ? `${stats.credit.toLocaleString("fa-IR")}` : "۰"}
          icon={CreditCard}
          color="purple"
        />
      </div>

      {/* Navigation Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <div className="snap-x overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto w-max min-w-full justify-start gap-1 rounded-xl bg-muted/60 p-1 lg:w-full">
            <TabsTrigger
              value="bulk"
              className="min-h-10 flex-none snap-start gap-2 rounded-lg px-4 py-2 text-xs font-medium sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
            >
              <Megaphone className="size-4 shrink-0 text-primary" />
              <span className="whitespace-nowrap lg:truncate">ارسال گروهی</span>
            </TabsTrigger>
            <TabsTrigger
              value="like-to-like"
              className="min-h-10 flex-none snap-start gap-2 rounded-lg px-4 py-2 text-xs font-medium sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
            >
              <Radio className="size-4 shrink-0 text-primary" />
              <span className="whitespace-nowrap lg:truncate">ارسال نظیر به نظیر</span>
            </TabsTrigger>
            <TabsTrigger
              value="history"
              className="min-h-10 flex-none snap-start gap-2 rounded-lg px-4 py-2 text-xs font-medium sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
            >
              <Layers className="size-4 shrink-0" />
              <span className="whitespace-nowrap lg:truncate">تاریخچه کمپین‌ها</span>
            </TabsTrigger>
            <TabsTrigger
              value="templates"
              className="min-h-10 flex-none snap-start gap-2 rounded-lg px-4 py-2 text-xs font-medium sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
            >
              <Sparkles className="size-4 shrink-0 text-amber-500" />
              <span className="whitespace-nowrap lg:truncate">قالب‌های پیامک</span>
            </TabsTrigger>
            {isSuperAdmin && (
              <TabsTrigger
                value="settings"
                className="min-h-10 flex-none snap-start gap-2 rounded-lg px-4 py-2 text-xs font-medium sm:text-sm md:min-h-0 lg:min-w-0 lg:flex-1"
              >
                <Smartphone className="size-4 shrink-0 text-muted-foreground" />
                <span className="whitespace-nowrap lg:truncate">وضعیت و خط ارسال</span>
              </TabsTrigger>
            )}
          </TabsList>
        </div>

        <TabsContent value="bulk" className="space-y-4 focus-visible:outline-none">
          <BulkSendTab
            onSuccess={() => void fetchStats()}
            onSwitchToLikeToLike={() => setActiveTab("like-to-like")}
          />
        </TabsContent>

        <TabsContent value="like-to-like" className="space-y-4 focus-visible:outline-none">
          <LikeToLikeTab onSuccess={() => void fetchStats()} />
        </TabsContent>

        <TabsContent value="history" className="space-y-4 focus-visible:outline-none">
          <CampaignHistoryTab />
        </TabsContent>

        <TabsContent value="templates" className="space-y-4 focus-visible:outline-none">
          <TemplateManagerTab />
        </TabsContent>

        {isSuperAdmin && (
          <TabsContent value="settings" className="space-y-4 focus-visible:outline-none">
            <SMSSettingsTab />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
