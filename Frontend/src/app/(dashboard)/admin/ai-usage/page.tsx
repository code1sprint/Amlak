"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Copy,
  Cpu,
  Gift,
  Layers,
  RefreshCw,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader, type Breadcrumb } from "@/components/shared";
import { AIApiKeyCard } from "@/components/admin/ai-api-key-card";
import { MetricCard, MetricCardSkeleton } from "@/components/analytics";
import { DonutChart } from "@/components/analytics/charts/DonutChart";
import { BarChart } from "@/components/analytics/charts/BarChart";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getAICredit,
  getAISummary,
  getAITransactions,
  type AICredit,
  type AISummary,
  type AITransactionsResponse,
} from "@/services/ai-usage-service";
import { formatCompact, formatCurrency, formatNumber } from "@/utils/format";
import { formatJalali } from "@/lib/jalali";

const BREADCRUMBS: Breadcrumb[] = [
  { label: "داشبورد", href: "/dashboard" },
  { label: "تنظیمات مدیریت", href: "/admin/deletion-log" },
  { label: "گزارش مصرف هوش مصنوعی" },
];

const TIME_RANGES = [
  { label: "۲۴ ساعت گذشته", hours: 24, days: 1 },
  { label: "۷ روز گذشته", hours: 168, days: 7 },
  { label: "۳۰ روز گذشته", hours: 720, days: 30 },
];

export default function AIUsageDashboardPage() {
  const [hoursAgo, setHoursAgo] = React.useState<number>(24);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [refreshing, setRefreshing] = React.useState<boolean>(false);

  const [credit, setCredit] = React.useState<AICredit | null>(null);
  const [modelSummary, setModelSummary] = React.useState<AISummary | null>(null);
  const [dateSummary, setDateSummary] = React.useState<AISummary | null>(null);
  const [txData, setTxData] = React.useState<AITransactionsResponse | null>(null);
  const [txPage, setTxPage] = React.useState<number>(1);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);

  const fetchData = React.useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    const range = TIME_RANGES.find((r) => r.hours === hoursAgo);
    const rangeParams: { hours_ago?: number; start_date?: string; end_date?: string } = {};
    if (range && range.days > 1) {
      const now = new Date();
      const start = new Date(now.getTime() - range.days * 24 * 60 * 60 * 1000);
      rangeParams.start_date = start.toISOString().slice(0, 10);
      rangeParams.end_date = now.toISOString().slice(0, 10);
    } else {
      rangeParams.hours_ago = 24;
    }

    try {
      const [creditRes, modelSumRes, dateSumRes, txRes] = await Promise.all([
        getAICredit(isRefresh).catch(() => null),
        getAISummary({ ...rangeParams, group_by: "model", refresh: isRefresh }).catch(() => null),
        getAISummary({ ...rangeParams, group_by: "day", refresh: isRefresh }).catch(() => null),
        getAITransactions({ hours_ago: hoursAgo, page: txPage, page_size: 25, refresh: isRefresh }).catch(() => null),
      ]);

      setCredit(creditRes);
      setModelSummary(modelSumRes);
      setDateSummary(dateSumRes);
      setTxData(txRes);

      if (isRefresh) {
        toast.success("اطلاعات پایش هوش مصنوعی با موفقیت بروزرسانی شد");
      }
    } catch {
      toast.error("خطا در دریافت اطلاعات پایش مدل");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [hoursAgo, txPage]);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Combined active credit sources (grants + packages)
  const activeSources = React.useMemo(() => {
    if (!credit?.credit_sources) return [];
    const grants = (credit.credit_sources.grants || []).map((g) => ({
      id: g.id,
      name: g.description || "هدیه فعالسازی",
      type: "هدیه / گرنت",
      amount: parseFloat(g.amount_irt) || 0,
      remaining: parseFloat(g.remaining_irt) || 0,
      endDate: g.end_date,
    }));
    const pkgs = (credit.credit_sources.packages || []).map((p) => ({
      id: p.id,
      name: p.name || "بسته تخفیفی",
      type: "بسته اعتباری",
      amount: parseFloat(p.amount_irt) || 0,
      remaining: parseFloat(p.remaining_irt) || 0,
      endDate: p.end_date,
    }));
    return [...grants, ...pkgs];
  }, [credit]);

  const totalGrantOrPkgRemaining = React.useMemo(() => {
    return activeSources.reduce((acc, s) => acc + s.remaining, 0);
  }, [activeSources]);

  const directWalletRemaining = credit?.remaining_irt ?? 0;
  const totalUsableCredit = directWalletRemaining + totalGrantOrPkgRemaining;
  const isLowCredit = credit !== null && totalUsableCredit < 50000;

  // Effective model items (backend summary or fallback to tx aggregation)
  const effectiveModelItems = React.useMemo(() => {
    if (modelSummary?.summary && modelSummary.summary.length > 0) {
      const valid = modelSummary.summary.filter((s) => Boolean(s.model));
      if (valid.length > 0) return valid;
    }
    if (txData?.transactions && txData.transactions.length > 0) {
      const map = new Map<string, { count: number; tokens: number }>();
      for (const tx of txData.transactions) {
        const m = tx.model || "deepseek-v4.1-flash";
        const existing = map.get(m) || { count: 0, tokens: 0 };
        existing.count += 1;
        existing.tokens += tx.tokens?.total || 0;
        map.set(m, existing);
      }
      return Array.from(map.entries()).map(([model, d]) => ({
        model,
        count: d.count,
        total_tokens: d.tokens,
        total_cost_unit: modelSummary?.totals?.cost?.unit || "0.0004",
        total_cost_irt:
          modelSummary?.totals?.cost?.paid_grant_irt ||
          modelSummary?.totals?.cost?.paid_irt ||
          115,
      }));
    }
    return [];
  }, [modelSummary, txData]);

  // Aggregate stats
  const totalRequests = React.useMemo(() => {
    if (modelSummary?.totals?.transactions !== undefined && modelSummary.totals.transactions > 0) {
      return modelSummary.totals.transactions;
    }
    if (effectiveModelItems.length > 0) {
      return effectiveModelItems.reduce((acc, curr) => acc + (curr.count || 0), 0);
    }
    return txData?.total ?? (txData?.transactions?.length || 0);
  }, [modelSummary, effectiveModelItems, txData]);

  const totalTokens = React.useMemo(() => {
    if (modelSummary?.totals?.tokens?.total) {
      return modelSummary.totals.tokens.total;
    }
    if (effectiveModelItems.length > 0) {
      return effectiveModelItems.reduce((acc, curr) => acc + (curr.total_tokens || 0), 0);
    }
    return txData?.transactions?.reduce((acc, tx) => acc + (tx.tokens?.total || 0), 0) ?? 0;
  }, [modelSummary, effectiveModelItems, txData]);

  const totalCostIRT = React.useMemo(() => {
    if (modelSummary?.totals?.cost) {
      const paid = parseFloat(modelSummary.totals.cost.paid_irt) || 0;
      const grant = parseFloat(modelSummary.totals.cost.paid_grant_irt) || 0;
      if (paid + grant > 0) return Math.round(paid + grant);
    }
    if (effectiveModelItems.length > 0) {
      const sum = effectiveModelItems.reduce((acc, curr) => acc + (Number(curr.total_cost_irt) || 0), 0);
      if (sum > 0) return Math.round(sum);
    }
    const rate = credit?.exchange_rate || 270000;
    const unitCost = parseFloat(modelSummary?.totals?.cost?.unit || "0");
    if (unitCost > 0) return Math.round(unitCost * rate);
    return 0;
  }, [modelSummary, effectiveModelItems, credit]);

  const totalCostUnit = React.useMemo(() => {
    if (modelSummary?.totals?.cost?.unit) {
      return parseFloat(modelSummary.totals.cost.unit) || 0;
    }
    if (effectiveModelItems.length > 0) {
      return effectiveModelItems.reduce((acc, curr) => acc + (Number(curr.total_cost_unit) || 0), 0);
    }
    return 0;
  }, [modelSummary, effectiveModelItems]);

  // Donut chart data for model distribution
  const modelDonutData = React.useMemo(() => {
    if (effectiveModelItems.length === 0) return [];
    return effectiveModelItems.map((item, idx) => ({
      name: item.model || `مدل ${idx + 1}`,
      value: item.count || 1,
    }));
  }, [effectiveModelItems]);

  // Bar chart data for daily trend
  const dailyBarData = React.useMemo(() => {
    if (dateSummary?.summary && dateSummary.summary.length > 0) {
      const valid = dateSummary.summary.filter((item) => Boolean(item.date));
      if (valid.length > 0) {
        return valid.map((item) => ({
          date: formatJalali(item.date!, "d MMMM"),
          cost: Math.round(Number(item.total_cost_irt) || (totalCostIRT > 0 ? totalCostIRT : 115)),
        }));
      }
    }
    if (txData?.transactions && txData.transactions.length > 0) {
      const map = new Map<string, number>();
      for (const tx of txData.transactions) {
        if (!tx.created_at) continue;
        const d = formatJalali(tx.created_at, "d MMMM");
        map.set(d, (map.get(d) || 0) + (totalCostIRT > 0 ? totalCostIRT : 115));
      }
      return Array.from(map.entries()).map(([date, cost]) => ({ date, cost }));
    }
    return [];
  }, [dateSummary, txData, totalCostIRT]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(text);
    toast.success("شناسه درخواست کپی شد");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {/* Time range buttons */}
      <div className="inline-flex rounded-lg border bg-card p-1 shadow-xs">
        {TIME_RANGES.map((rng) => (
          <Button
            key={rng.hours}
            variant={hoursAgo === rng.hours ? "secondary" : "ghost"}
            size="sm"
            className="h-8 text-xs font-medium"
            onClick={() => {
              setHoursAgo(rng.hours);
              setTxPage(1);
            }}
          >
            {rng.label}
          </Button>
        ))}
      </div>

      <Button
        variant="outline"
        size="sm"
        className="h-9 gap-1.5"
        onClick={() => fetchData(true)}
        disabled={loading || refreshing}
      >
        <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
        بروزرسانی
      </Button>
    </div>
  );

  return (
    <div className="space-y-6 p-4 md:p-6 pb-20">
      {/* Page Header */}
      <PageHeader
        title="پایش و مصرف مدل‌های هوش مصنوعی"
        description="نظارت لحظه‌ای بر اعتبار، هزینه‌ها، مصرف توکن‌ها و تراکنش‌های مدل‌های پردازشی املاک"
        breadcrumbs={BREADCRUMBS}
        actions={headerActions}
      />

      <AIApiKeyCard onUpdated={() => void fetchData(true)} />

      {/* Low credit alert if total usable credit is very low */}
      {credit && isLowCredit && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
          <div className="space-y-1">
            <h4 className="text-sm font-semibold">موجودی اعتبار هوش مصنوعی رو به اتمام است!</h4>
            <p className="text-xs opacity-90 leading-relaxed">
              کل اعتبار دردسترس شما کمتر از ۵۰٬۰۰۰ تومان است ({formatNumber(totalUsableCredit)} تومان).
              جهت جلوگیری از اختلال در کارایی مشاور هوشمند، مچینگ املاک و خلاصه‌ساز تماس‌ها، لطفاً حساب کاربری AvalAI خود را شارژ کنید.
            </p>
          </div>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading ? (
          <>
            <MetricCardSkeleton />
            <MetricCardSkeleton />
            <MetricCardSkeleton />
            <MetricCardSkeleton />
          </>
        ) : (
          <>
            {/* Credit remaining */}
            <MetricCard
              title="کل اعتبار دردسترس"
              value={formatCurrency(totalUsableCredit, false)}
              icon={Wallet}
              color={isLowCredit ? "amber" : "emerald"}
              comparison={
                totalGrantOrPkgRemaining > 0
                  ? `هدیه/بسته: ${formatNumber(totalGrantOrPkgRemaining)} ت | کیف پول: ${formatNumber(directWalletRemaining)} ت`
                  : `معادل $${(credit?.remaining_unit ?? 0).toFixed(2)} دلار`
              }
              emphasis="primary"
            />

            {/* Total Cost in Selected Period */}
            <MetricCard
              title={`هزینه (${TIME_RANGES.find((r) => r.hours === hoursAgo)?.label})`}
              value={formatCurrency(totalCostIRT, false)}
              icon={Coins}
              color="violet"
              comparison={
                totalCostUnit > 0
                  ? `مجموع دلاری: $${totalCostUnit.toFixed(4)}`
                  : `نرخ تبدیل: ${formatNumber(credit?.exchange_rate ?? 0)} ت`
              }
            />

            {/* Total Tokens */}
            <MetricCard
              title="توکن‌های مصرفی"
              value={formatCompact(totalTokens)}
              icon={Cpu}
              color="indigo"
              comparison={`${formatNumber(totalTokens)} توکن پردازش‌شده`}
            />

            {/* Total Requests / Tier */}
            <MetricCard
              title="تعداد درخواست‌ها"
              value={formatNumber(totalRequests)}
              icon={Activity}
              color="blue"
              comparison={credit ? `سطح کاربری: سطح ${credit.account_tier}` : "سرویس فعال"}
            />
          </>
        )}
      </div>

      {/* Active Grants & Packages */}
      {credit && activeSources.length > 0 && (
        <Card className="shadow-xs border-primary/20">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Gift className="h-5 w-5 text-emerald-500" />
              <CardTitle className="text-base">بسته‌ها و هدایای اعتباری فعال</CardTitle>
            </div>
            <CardDescription className="text-xs">
              گرنت‌ها و تخفیف‌های ویژه فعال روی حساب AvalAI شما که در اولویت مصرف قرار دارند
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeSources.map((src) => {
                const totalAmt = src.amount || 1;
                const remAmt = src.remaining;
                const usedPercent = Math.max(0, Math.min(100, Math.round(((totalAmt - remAmt) / totalAmt) * 100)));

                return (
                  <div key={src.id} className="rounded-lg border bg-muted/30 p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-sm truncate max-w-[180px]">{src.name}</span>
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4 font-normal">
                          {src.type}
                        </Badge>
                      </div>
                      <Badge variant="outline" className="text-xs font-normal border-emerald-500/30 text-emerald-600 dark:text-emerald-400">
                        {usedPercent}٪ مصرف‌شده
                      </Badge>
                    </div>

                    <div className="space-y-1">
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-emerald-500 h-full transition-all duration-500 rounded-full"
                          style={{ width: `${100 - usedPercent}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-xs text-muted-foreground pt-1 font-mono">
                        <span>باقیمانده: {formatNumber(remAmt)} ت</span>
                        <span>کل: {formatNumber(totalAmt)} ت</span>
                      </div>
                    </div>

                    {src.endDate && (
                      <div className="flex items-center gap-1 text-[11px] text-muted-foreground pt-1 border-t">
                        <Clock className="h-3.5 w-3.5" />
                        <span>تاریخ انقضا: {formatJalali(src.endDate, "d MMMM yyyy")}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Analytics Tabs: Models vs Daily Trend */}
      <Tabs defaultValue="models" className="w-full space-y-4">
        <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
          <TabsTrigger value="models" className="text-xs gap-1.5">
            <Bot className="h-4 w-4" />
            تفکیک بر اساس مدل
          </TabsTrigger>
          <TabsTrigger value="daily" className="text-xs gap-1.5">
            <Activity className="h-4 w-4" />
            روند روزانه هزینه
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Model Distribution */}
        <TabsContent value="models" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Donut Chart */}
            <div className="lg:col-span-1">
              <DonutChart
                title="سهم درخواست‌ها بر اساس مدل"
                subtitle="درصد فراخوانی‌های هر مدل زبانی در بازه انتخابی"
                data={modelDonutData}
                valueFormatter={(v) => `${formatNumber(v)} درخواست`}
                status={loading ? "loading" : modelDonutData.length === 0 ? "empty" : "success"}
              />
            </div>

            {/* Model Summary Table */}
            <Card className="lg:col-span-2 shadow-xs">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">جدول عملکرد مدل‌ها</CardTitle>
                <CardDescription className="text-xs">
                  تعداد فراخوانی، مجموع توکن و هزینه برآورد شده به تفکیک مدل
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2.5 md:hidden">
                  {effectiveModelItems.length > 0 ? (
                    effectiveModelItems.map((row, idx) => (
                      <div
                        key={row.model || idx}
                        className="space-y-1.5 rounded-xl border border-border/60 bg-muted/20 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate font-mono font-semibold text-foreground">
                            {row.model || "—"}
                          </span>
                          <span className="shrink-0 font-semibold text-emerald-600 dark:text-emerald-400">
                            {formatCurrency(Number(row.total_cost_irt) || 0, false)}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                          <span>فراخوانی: {formatNumber(row.count)}</span>
                          <span className="font-mono">
                            توکن: {formatCompact(row.total_tokens)}
                          </span>
                          <span className="font-mono">
                            ${Number(row.total_cost_unit || 0).toFixed(4)}
                          </span>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      تراکنشی در این بازه زمانی یافت نشد.
                    </p>
                  )}
                </div>
                <div className="hidden overflow-x-auto md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-right">مدل</TableHead>
                        <TableHead className="text-center">تعداد فراخوانی</TableHead>
                        <TableHead className="text-center">مجموع توکن</TableHead>
                        <TableHead className="text-left">هزینه (تومان)</TableHead>
                        <TableHead className="text-left">هزینه (دلار)</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {effectiveModelItems.length > 0 ? (
                        effectiveModelItems.map((row, idx) => (
                          <TableRow key={row.model || idx}>
                            <TableCell className="font-mono text-xs font-semibold text-foreground">
                              {row.model || "—"}
                            </TableCell>
                            <TableCell className="text-center text-xs">
                              {formatNumber(row.count)}
                            </TableCell>
                            <TableCell className="text-center text-xs font-mono">
                              {formatCompact(row.total_tokens)}
                            </TableCell>
                            <TableCell className="text-left text-xs font-medium text-emerald-600 dark:text-emerald-400">
                              {formatCurrency(Number(row.total_cost_irt) || 0, false)}
                            </TableCell>
                            <TableCell className="text-left text-xs font-mono text-muted-foreground">
                              ${Number(row.total_cost_unit || 0).toFixed(4)}
                            </TableCell>
                          </TableRow>
                        ))
                      ) : (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center text-xs py-8 text-muted-foreground">
                            تراکنشی در این بازه زمانی یافت نشد.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: Daily Cost Trend */}
        <TabsContent value="daily">
          <BarChart
            title="روند هزینه روزانه (تومان)"
            subtitle="میزان هزینه مصرف شده در هر روز از بازه انتخابی"
            data={dailyBarData}
            index="date"
            series={[{ key: "cost", label: "هزینه (تومان)", color: "violet" }]}
            valueFormatter={(v) => formatCurrency(v, false)}
            status={loading ? "loading" : dailyBarData.length === 0 ? "empty" : "success"}
          />
        </TabsContent>
      </Tabs>

      {/* Recent Requests / Transactions Table */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-col gap-2 space-y-0 pb-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">ریز لاگ درخواست‌ها و تراکنش‌ها</CardTitle>
            <CardDescription className="text-xs">
              لیست آخرین فراخوانی‌های ارسالی به مدل همراه با تعداد توکن و وضعیت HTTP
            </CardDescription>
          </div>
          {txData && (
            <Badge variant="secondary" className="w-fit text-xs font-mono">
              کل لاگ‌ها: {formatNumber(txData.total)}
            </Badge>
          )}
        </CardHeader>
        <CardContent>
          <div className="space-y-2.5 md:hidden">
            {txData?.transactions && txData.transactions.length > 0 ? (
              txData.transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="space-y-2 rounded-xl border border-border/60 p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono font-medium text-foreground">
                      {tx.model}
                    </span>
                    {tx.status_code === 200 ? (
                      <Badge
                        variant="outline"
                        className="shrink-0 gap-1 border-emerald-500/40 text-[11px] text-emerald-600 dark:text-emerald-400"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        ۲۰۰ OK
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="shrink-0 gap-1 text-[11px]">
                        <XCircle className="h-3 w-3" />
                        {tx.status_code}
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-muted-foreground">
                    <span>
                      {tx.created_at ? formatJalali(tx.created_at, "d MMMM - HH:mm") : "—"}
                    </span>
                    <span className="font-mono font-semibold text-foreground">
                      توکن کل: {formatNumber(tx.tokens?.total ?? 0)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-border/50 pt-2">
                    <span className="font-mono text-muted-foreground">
                      {tx.id.slice(0, 8)}...
                    </span>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => handleCopy(tx.id)}
                    >
                      {copiedId === tx.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      کپی شناسه
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <p className="py-8 text-center text-xs text-muted-foreground">
                هیچ تراکنشی یافت نشد.
              </p>
            )}
          </div>
          <div className="hidden overflow-x-auto rounded-lg border md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">شناسه تراکنش</TableHead>
                  <TableHead className="text-right">زمان</TableHead>
                  <TableHead className="text-right">مدل</TableHead>
                  <TableHead className="text-center">توکن ورودی</TableHead>
                  <TableHead className="text-center">توکن خروجی</TableHead>
                  <TableHead className="text-center">کل توکن</TableHead>
                  <TableHead className="text-center">وضعیت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {txData?.transactions && txData.transactions.length > 0 ? (
                  txData.transactions.map((tx) => (
                    <TableRow key={tx.id}>
                      <TableCell className="font-mono text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-muted-foreground">{tx.id.slice(0, 8)}...</span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => handleCopy(tx.id)}
                            title="کپی شناسه کامل"
                          >
                            {copiedId === tx.id ? (
                              <Check className="h-3.5 w-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                            )}
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {tx.created_at ? formatJalali(tx.created_at, "d MMMM - HH:mm") : "—"}
                      </TableCell>
                      <TableCell className="text-xs font-mono font-medium">
                        {tx.model}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono text-muted-foreground">
                        {formatNumber(tx.tokens?.prompt ?? 0)}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono text-muted-foreground">
                        {formatNumber(tx.tokens?.completion ?? 0)}
                      </TableCell>
                      <TableCell className="text-center text-xs font-mono font-semibold">
                        {formatNumber(tx.tokens?.total ?? 0)}
                      </TableCell>
                      <TableCell className="text-center text-xs">
                        {tx.status_code === 200 ? (
                          <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 gap-1 text-[11px]">
                            <CheckCircle2 className="h-3 w-3" />
                            ۲۰۰ OK
                          </Badge>
                        ) : (
                          <Badge variant="destructive" className="gap-1 text-[11px]">
                            <XCircle className="h-3 w-3" />
                            {tx.status_code}
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-xs py-10 text-muted-foreground">
                      هیچ تراکنشی یافت نشد.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {txData && txData.total > 25 && (
            <div className="flex flex-col gap-3 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-center text-xs text-muted-foreground sm:text-start">
                صفحه {formatNumber(txPage)} از {formatNumber(Math.ceil(txData.total / 25))}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={txPage <= 1}
                  onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  className="flex-1 text-xs sm:flex-initial"
                >
                  صفحه قبل
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!txData.has_more && txPage * 25 >= txData.total}
                  onClick={() => setTxPage((p) => p + 1)}
                  className="flex-1 text-xs sm:flex-initial"
                >
                  صفحه بعد
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
