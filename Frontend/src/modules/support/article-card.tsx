"use client";

/**
 * AMLAK CRM — Article Card Component
 * ----------------------------------
 * Interactive card representing a knowledge base article in the support center.
 */

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeftIcon,
  BellRingIcon,
  BookOpenIcon,
  Building2Icon,
  ClockIcon,
  FilterIcon,
  HandshakeIcon,
  SparklesIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { SupportArticle } from "./articles-data";

export interface ArticleCardProps {
  article: SupportArticle;
  featured?: boolean;
}

const ARTICLE_ICONS: Record<
  string,
  { icon: LucideIcon; colorClass: string }
> = {
  "customer-management": {
    icon: UsersIcon,
    colorClass: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25",
  },
  "properties-guide": {
    icon: Building2Icon,
    colorClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
  },
  "leads-and-funnel": {
    icon: FilterIcon,
    colorClass: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  },
  "smart-matching": {
    icon: SparklesIcon,
    colorClass: "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25",
  },
  "activities-and-followup": {
    icon: BellRingIcon,
    colorClass: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25",
  },
  "deals-management": {
    icon: HandshakeIcon,
    colorClass: "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25",
  },
};

function stripEnglish(text: string): string {
  return text
    .replace(/\s*\([A-Za-z0-9\s&/_+-]+\)/g, "")
    .replace(/[A-Za-z]+/g, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function ArticleCard({ article, featured }: ArticleCardProps) {
  const meta = ARTICLE_ICONS[article.slug] ?? {
    icon: BookOpenIcon,
    colorClass: "bg-primary/10 text-primary border-primary/25",
  };
  const Icon = meta.icon;

  const displayTitle = React.useMemo(
    () => stripEnglish(article.title),
    [article.title],
  );
  const displaySummary = React.useMemo(
    () => stripEnglish(article.summary),
    [article.summary],
  );
  const displayAudience = React.useMemo(
    () => (article.targetAudience ? stripEnglish(article.targetAudience) : null),
    [article.targetAudience],
  );

  return (
    <Card
      className={cn(
        "group relative flex flex-col justify-between overflow-hidden border-border/80 transition-all duration-200 hover:-translate-y-1 hover:border-primary/50 hover:shadow-lg",
        featured && "border-primary/40 bg-gradient-to-br from-primary/[0.03] to-primary/[0.08] ring-1 ring-primary/20",
      )}
    >
      <div className="p-5">
        {/* Top Badges */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-xl border shadow-2xs transition-transform duration-200 group-hover:scale-110",
                meta.colorClass,
              )}
            >
              <Icon className="size-5" />
            </div>
            <Badge
              variant="outline"
              className={cn("text-[11px] font-medium border", article.badgeTone)}
            >
              {article.category}
            </Badge>
          </div>
          <span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
            <ClockIcon className="size-3" />
            {article.readTime}
          </span>
        </div>

        {/* Title */}
        <h3 className="mt-3.5 text-base font-bold leading-snug text-foreground transition-colors group-hover:text-primary">
          <Link href={`/support/articles/${article.slug}`} className="focus:outline-hidden">
            {displayTitle}
          </Link>
        </h3>

        {/* Summary */}
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
          {displaySummary}
        </p>

        {/* Target Audience */}
        {displayAudience && (
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <UsersIcon className="size-3 shrink-0 text-primary/70" />
            <span className="truncate">{displayAudience}</span>
          </div>
        )}
      </div>

      {/* Footer Link */}
      <div className="border-t border-border/50 bg-muted/20 px-5 py-3">
        <Link
          href={`/support/articles/${article.slug}`}
          className="flex items-center justify-between text-xs font-semibold text-primary group-hover:underline"
        >
          <span>مطالعه مقاله و راهنمای تصویری</span>
          <ArrowLeftIcon className="size-3.5 transition-transform group-hover:-translate-x-1" />
        </Link>
      </div>
    </Card>
  );
}
