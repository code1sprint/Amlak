"use client";

import * as React from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Layers,
  Megaphone,
  Radio,
  RotateCcw,
  Search,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import type { MarketingCampaign } from "@/types";
import { CampaignStatus, CampaignType } from "@/types";
import {
  CAMPAIGN_STATUS_COLORS,
  CAMPAIGN_STATUS_LABELS,
} from "@/constants";
import {
  cancelScheduledCampaign,
  getCampaigns,
} from "@/services/marketing-service";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export function CampaignHistoryTab() {
  const [campaigns, setCampaigns] = React.useState<MarketingCampaign[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("ALL");
  const [statusFilter, setStatusFilter] = React.useState("ALL");
  const [page, setPage] = React.useState(1);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalCount, setTotalCount] = React.useState(0);

  const fetchList = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await getCampaigns({
        page,
        limit: 10,
        search: search || undefined,
        type: typeFilter !== "ALL" ? typeFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
      });
      setCampaigns(res.data);
      if (res.pagination) {
        setTotalPages(res.pagination.totalPages || 1);
        setTotalCount(res.pagination.total || 0);
      }
    } catch (err) {
      console.error("Error loading campaigns:", err);
      toast.error("خطا در دریافت تاریخچه کمپین‌ها");
    } finally {
      setLoading(false);
    }
  }, [page, search, typeFilter, statusFilter]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      void fetchList();
    }, 300);
    return () => clearTimeout(timer);
  }, [fetchList]);

  async function handleCancelScheduled(id: string) {
    if (!confirm("آیا از لغو این کمپین زمان‌بندی‌شده اطمینان دارید؟")) return;
    try {
      await cancelScheduledCampaign(id);
      toast.success("ارسال زمان‌بندی‌شده لغو شد");
      void fetchList();
    } catch (err: any) {
      toast.error(err?.message || "خطا در لغو ارسال");
    }
  }

  return (
    <div className="space-y-4">
      {/* Search and Filters */}
      <Card className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 md:grid-cols-4">
        <div className="relative">
          <Search className="absolute right-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="جستجو بر اساس عنوان یا متن..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="pr-9 text-xs"
          />
        </div>

        <Select
          value={typeFilter}
          onValueChange={(val) => {
            setTypeFilter(val || "ALL");
            setPage(1);
          }}
        >
          <SelectTrigger className="text-xs">
            <SelectValue placeholder="نوع ارسال" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه نوع‌های ارسال</SelectItem>
            <SelectItem value={CampaignType.BULK}>ارسال گروهی</SelectItem>
            <SelectItem value={CampaignType.LIKE_TO_LIKE}>ارسال نظیر به نظیر</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={statusFilter}
          onValueChange={(val) => {
            setStatusFilter(val || "ALL");
            setPage(1);
          }}
        >
          <SelectTrigger className="text-xs">
            <SelectValue placeholder="وضعیت کمپین" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">همه وضعیت‌ها</SelectItem>
            {Object.values(CampaignStatus).map((st) => (
              <SelectItem key={st} value={st}>
                {CAMPAIGN_STATUS_LABELS[st]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <div className="flex items-center justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => void fetchList()}
            className="flex items-center gap-1.5 text-xs w-full sm:w-auto"
          >
            <RotateCcw className="size-3.5" />
            به‌روزرسانی لیست
          </Button>
        </div>
      </Card>

      {/* Campaigns Table */}
      <Card className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-muted/40 text-muted-foreground border-b">
              <tr>
                <th className="p-3">عنوان کمپین</th>
                <th className="p-3">نوع ارسال</th>
                <th className="p-3">خط ارسال</th>
                <th className="p-3 text-center">کل مخاطبان</th>
                <th className="p-3 text-center">پذیرفته‌شده</th>
                <th className="p-3 text-center">تحویل‌شده</th>
                <th className="p-3 text-center">ناموفق</th>
                <th className="p-3">وضعیت</th>
                <th className="p-3">تاریخ ثبت</th>
                <th className="p-3 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {loading ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-muted-foreground">
                    در حال بارگذاری کمپین‌ها...
                  </td>
                </tr>
              ) : campaigns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-muted-foreground">
                    هیچ کمپین پیامکی‌ای یافت نشد.
                  </td>
                </tr>
              ) : (
                campaigns.map((c) => {
                  const statusColor = CAMPAIGN_STATUS_COLORS[c.status] || "badge-neutral";
                  const dateStr = new Date(c.createdAt).toLocaleDateString("fa-IR");
                  const timeStr = new Date(c.createdAt).toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  return (
                    <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3 font-semibold text-foreground">
                        <Link
                          href={`/marketing/campaigns/${c.id}`}
                          className="hover:underline flex items-center gap-1.5"
                        >
                          {c.type === CampaignType.BULK ? (
                            <Megaphone className="size-3.5 text-primary shrink-0" />
                          ) : (
                            <Radio className="size-3.5 text-violet-500 shrink-0" />
                          )}
                          <span>{c.title}</span>
                        </Link>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <Badge variant="outline" className="text-[11px]">
                          {c.type === CampaignType.BULK ? "ارسال گروهی" : "نظیر به نظیر"}
                        </Badge>
                      </td>
                      <td className="p-3 font-mono text-muted-foreground">{c.lineNumber}</td>
                      <td className="p-3 text-center font-bold">{c.totalRecipients}</td>
                      <td className="p-3 text-center font-medium text-emerald-600">
                        {c.acceptedCount}
                      </td>
                      <td className="p-3 text-center font-medium text-cyan-600">
                        {c.deliveredCount}
                      </td>
                      <td className="p-3 text-center font-medium text-destructive">
                        {c.failedCount}
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium", statusColor)}>
                          {CAMPAIGN_STATUS_LABELS[c.status] || c.status}
                        </span>
                      </td>
                      <td className="p-3 whitespace-nowrap text-muted-foreground">
                        {dateStr} <span className="text-[10px] font-mono">({timeStr})</span>
                      </td>
                      <td className="p-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link href={`/marketing/campaigns/${c.id}`}>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs flex items-center gap-1 px-2.5"
                            >
                              <Eye className="size-3.5" />
                              مشاهده
                            </Button>
                          </Link>
                          {c.status === CampaignStatus.SCHEDULED && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleCancelScheduled(c.id)}
                              className="h-7 text-xs text-destructive hover:bg-destructive/10"
                            >
                              لغو زمان‌بندی
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t p-3 text-xs text-muted-foreground">
            <span>
              نمایش صفحه {page} از {totalPages} ({totalCount} کمپین)
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="h-7 text-xs"
              >
                صفحه قبل
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="h-7 text-xs"
              >
                صفحه بعد
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
