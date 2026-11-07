"use client";

import * as React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Building2,
  ExternalLink,
  User as UserIcon,
  FileCheck2,
  Phone,
  ArrowLeft,
  BookOpen,
  Clock,
} from "lucide-react";
import { getPropertyById } from "@/services/property-service";
import { getCustomerById } from "@/services/customer-service";
import { getDealById } from "@/services/deal-service";
import { SUPPORT_ARTICLES } from "@/modules/support/articles-data";
import { resolveNavIcon } from "@/components/layout/nav-icons";
import { resolveMediaUrl } from "@/utils/media";
import { formatCurrency } from "@/utils/format";
import {
  extractInternalEntities,
  tokenizeTextWithLinks,
  type InternalEntity,
  type PageMeta,
} from "@/utils/internal-links";
import { cn } from "@/lib/utils";
import { DealType } from "@/types";

/* ============================================================================
 * Linkified Text Component
 * ========================================================================== */

interface LinkifiedTextProps {
  text?: string;
  className?: string;
  isMe?: boolean;
}

export function LinkifiedText({ text, className, isMe }: LinkifiedTextProps) {
  const tokens = React.useMemo(() => tokenizeTextWithLinks(text), [text]);

  if (!text) return null;

  return (
    <span className={className}>
      {tokens.map((token, idx) => {
        if (token.type === "link" && token.href) {
          return (
            <a
              key={idx}
              href={token.href}
              target={token.isInternal ? "_self" : "_blank"}
              rel="noopener noreferrer"
              dir="ltr"
              className={cn(
                "inline-block underline underline-offset-2 hover:opacity-80 transition-opacity font-mono text-[11px] sm:text-xs mx-0.5 break-all",
                isMe
                  ? "text-white/95 underline decoration-white/40 hover:decoration-white"
                  : "text-primary underline decoration-primary/40 hover:decoration-primary",
              )}
              onClick={(e) => e.stopPropagation()}
            >
              {token.content}
            </a>
          );
        }
        return <React.Fragment key={idx}>{token.content}</React.Fragment>;
      })}
    </span>
  );
}

/* ============================================================================
 * Property Preview Card
 * ========================================================================== */

interface PropertyPreviewProps {
  id: string;
  isMe?: boolean;
}

function PropertyPreview({ id }: PropertyPreviewProps) {
  const { data: property, isLoading, isError } = useQuery({
    queryKey: ["internal-preview-property", id],
    queryFn: () => getPropertyById(id),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border bg-card/60 p-3 w-full max-w-[320px] sm:max-w-[340px] animate-pulse my-1 space-y-2">
        <div className="h-28 bg-muted rounded-xl" />
        <div className="h-4 bg-muted rounded w-3/4" />
        <div className="h-3 bg-muted rounded w-1/2" />
      </div>
    );
  }

  if (isError || !property) {
    return null;
  }

  const firstImage = property.images?.[0];
  const hasRental =
    property.dealType === DealType.RENT ||
    (property.mortgage ?? 0) > 0 ||
    (property.rent ?? 0) > 0;

  const priceText = (() => {
    if (hasRental) {
      const mortgage = property.mortgage ?? 0;
      const rent = property.rent ?? 0;
      if (mortgage > 0 && rent > 0) {
        return `رهن: ${formatCurrency(mortgage, true)} | اجاره: ${formatCurrency(rent, true)}`;
      }
      if (mortgage > 0) return `رهن کامل: ${formatCurrency(mortgage, true)}`;
      if (rent > 0) return `اجاره: ${formatCurrency(rent, true)}`;
      return "رهن و اجاره";
    }
    if (property.price && property.price > 0) {
      return formatCurrency(property.price, false);
    }
    return "قیمت توافقی";
  })();

  const specParts = [
    property.area ? `${property.area} متر` : null,
    property.rooms ? `${property.rooms} خواب` : null,
    property.district || property.city || null,
  ].filter(Boolean);

  return (
    <div className="rounded-2xl overflow-hidden border bg-background text-foreground border-border/80 shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 text-right transition-all hover:shadow-md">
      {firstImage ? (
        <div className="relative h-32 w-full bg-muted overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={resolveMediaUrl(firstImage)}
            alt={property.title || "تصویر ملک"}
            className="h-full w-full object-cover transition-transform hover:scale-105 duration-200"
          />
          {property.code && (
            <span className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded font-mono">
              کد: {property.code}
            </span>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-center h-24 bg-muted/40 text-muted-foreground relative">
          <Building2 className="h-8 w-8 opacity-40" />
          {property.code && (
            <span className="absolute top-2 right-2 bg-black/60 backdrop-blur-md text-white text-[10px] px-2 py-0.5 rounded font-mono">
              کد: {property.code}
            </span>
          )}
        </div>
      )}

      <div className="p-3 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-xs font-semibold line-clamp-1 flex-1">
            {property.title || "فایل ملکی"}
          </h4>
        </div>

        {specParts.length > 0 && (
          <p className="text-[10px] text-muted-foreground line-clamp-1">
            {specParts.join(" • ")}
          </p>
        )}

        <p className="text-[11px] font-bold text-primary">{priceText}</p>

        <Link
          href={`/properties/${property.id}`}
          target="_blank"
          className="mt-1 flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
        >
          <span>مشاهده جزئیات ملک</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

/* ============================================================================
 * Customer Preview Card
 * ========================================================================== */

interface CustomerPreviewProps {
  id: string;
}

function CustomerPreview({ id }: CustomerPreviewProps) {
  const { data: customer, isLoading, isError } = useQuery({
    queryKey: ["internal-preview-customer", id],
    queryFn: () => getCustomerById(id),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border bg-card/60 p-3 w-full max-w-[320px] sm:max-w-[340px] animate-pulse my-1 space-y-2">
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="h-3 bg-muted rounded w-1/2" />
      </div>
    );
  }

  if (isError || !customer) {
    return null;
  }

  const phone = customer.maskedMobile || customer.mobile || customer.phone;

  return (
    <div className="rounded-2xl border bg-background text-foreground border-border/80 shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 p-3 text-right transition-all hover:shadow-md">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0 ring-1 ring-primary/20">
          <UserIcon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate">{customer.name}</p>
          <p className="text-[10px] text-muted-foreground">پرونده مشتری</p>
        </div>
      </div>

      {phone && (
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground mb-2.5">
          <Phone className="h-3 w-3 opacity-70" />
          <span dir="ltr" className="font-mono text-[10px]">
            {phone}
          </span>
        </div>
      )}

      <Link
        href={`/customers/${customer.id}`}
        target="_blank"
        className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
      >
        <span>مشاهده پرونده مشتری</span>
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}

/* ============================================================================
 * Deal Preview Card
 * ========================================================================== */

interface DealPreviewProps {
  id: string;
}

function DealPreview({ id }: DealPreviewProps) {
  const { data: deal, isLoading, isError } = useQuery({
    queryKey: ["internal-preview-deal", id],
    queryFn: () => getDealById(id),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="rounded-2xl border bg-card/60 p-3 w-full max-w-[320px] sm:max-w-[340px] animate-pulse my-1 space-y-2">
        <div className="h-4 bg-muted rounded w-2/3" />
        <div className="h-3 bg-muted rounded w-1/2" />
      </div>
    );
  }

  if (isError || !deal) {
    return null;
  }

  return (
    <div className="rounded-2xl border bg-background text-foreground border-border/80 shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 p-3 text-right transition-all hover:shadow-md">
      <div className="flex items-center gap-2 mb-2">
        <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0 ring-1 ring-emerald-500/20">
          <FileCheck2 className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate">
            {deal.title || `قرارداد ${deal.code || ""}`}
          </p>
          {deal.code && (
            <p className="text-[10px] font-mono text-muted-foreground">
              کد: {deal.code}
            </p>
          )}
        </div>
      </div>

      <Link
        href={`/deals/${deal.id}`}
        target="_blank"
        className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
      >
        <span>مشاهده جزئیات قرارداد</span>
        <ExternalLink className="h-3 w-3" />
      </Link>
    </div>
  );
}

/* ============================================================================
 * Static / Section Page Preview Card
 * ========================================================================== */

interface PagePreviewProps {
  pathname: string;
  pageMeta: PageMeta;
  isMe?: boolean;
}

function PagePreview({ pathname, pageMeta, isMe }: PagePreviewProps) {
  const Icon = resolveNavIcon(pageMeta.iconName);

  return (
    <div
      className={cn(
        "rounded-2xl border shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 overflow-hidden text-right transition-all hover:shadow-md",
        "bg-background text-foreground border-border/80",
      )}
    >
      {/* Top Header Strip resembling a browser/app tab */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-muted/50 border-b border-border/60 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1 font-medium">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          سامانه املاک
        </span>
        <span dir="ltr" className="font-mono text-[9px] opacity-75 truncate max-w-[140px]">
          {pathname}
        </span>
      </div>

      <div className="p-3">
        <div className="flex items-start gap-2.5 mb-2">
          <div className="p-2.5 rounded-xl bg-primary/10 text-primary shrink-0 ring-1 ring-primary/20">
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="text-xs font-bold leading-tight line-clamp-1">
                {pageMeta.title}
              </h4>
              {pageMeta.badge && (
                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold bg-primary/15 text-primary">
                  {pageMeta.badge}
                </span>
              )}
            </div>
            <p className="text-[10px] text-muted-foreground mt-0.5 font-medium">
              {pageMeta.subtitle}
            </p>
          </div>
        </div>

        {pageMeta.description && (
          <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed mb-3">
            {pageMeta.description}
          </p>
        )}

        <Link
          href={pathname}
          className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
        >
          <span>ورود به {pageMeta.title}</span>
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

/* ============================================================================
 * Article Preview Card
 * ========================================================================== */

interface ArticlePreviewProps {
  slug: string;
  isMe?: boolean;
}

function ArticlePreview({ slug }: ArticlePreviewProps) {
  const article = React.useMemo(
    () => SUPPORT_ARTICLES.find((a) => a.slug === slug),
    [slug],
  );

  if (!article) {
    return null;
  }

  return (
    <div
      className={cn(
        "rounded-2xl border shadow-sm w-full max-w-[320px] sm:max-w-[340px] my-1 overflow-hidden text-right transition-all hover:shadow-md",
        "bg-background text-foreground border-border/80",
      )}
    >
      {/* Top Header Strip with Category & Read Time */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-muted/50 border-b border-border/60 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1.5 font-medium text-primary">
          <BookOpen className="h-3.5 w-3.5" />
          {article.category || "مقاله آموزشی"}
        </span>
        <span className="flex items-center gap-1 font-mono text-[10px] opacity-80">
          <Clock className="h-3 w-3" />
          {article.readTime}
        </span>
      </div>

      <div className="p-3">
        <div className="flex items-start gap-2.5 mb-2">
          <div className="text-2xl p-1.5 rounded-xl bg-primary/10 shrink-0 leading-none">
            {article.icon || "📖"}
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-xs font-bold leading-snug line-clamp-2">
              {article.title}
            </h4>
          </div>
        </div>

        {article.summary && (
          <p className="text-[11px] text-muted-foreground line-clamp-3 leading-relaxed mb-2.5">
            {article.summary}
          </p>
        )}

        {article.targetAudience && (
          <div className="text-[10px] text-muted-foreground bg-muted/40 rounded-lg px-2.5 py-1.5 mb-3 line-clamp-1">
            <span className="font-semibold text-foreground/80">مخاطبین: </span>
            <span>{article.targetAudience}</span>
          </div>
        )}

        <Link
          href={`/support/articles/${article.slug}`}
          className="flex items-center justify-center gap-1.5 w-full rounded-xl bg-secondary text-secondary-foreground py-1.5 text-[11px] font-medium hover:bg-secondary/80 transition-colors shadow-2xs"
        >
          <span>مطالعه کامل مقاله</span>
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

/* ============================================================================
 * Main Internal Link Previews Container
 * ========================================================================== */

interface InternalLinkPreviewsProps {
  content?: string | null;
  isMe?: boolean;
}

export function InternalLinkPreviews({
  content,
  isMe,
}: InternalLinkPreviewsProps) {
  const entities = React.useMemo(() => extractInternalEntities(content), [content]);

  if (!entities || entities.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-col gap-1.5 mt-1">
      {entities.map((entity) => {
        if (entity.type === "property" && entity.id) {
          return (
            <PropertyPreview
              key={`prop-${entity.id}`}
              id={entity.id}
              isMe={isMe}
            />
          );
        }
        if (entity.type === "customer" && entity.id) {
          return (
            <CustomerPreview key={`cust-${entity.id}`} id={entity.id} />
          );
        }
        if (entity.type === "deal" && entity.id) {
          return <DealPreview key={`deal-${entity.id}`} id={entity.id} />;
        }
        if (entity.type === "article" && entity.id) {
          return (
            <ArticlePreview
              key={`article-${entity.id}`}
              slug={entity.id}
              isMe={isMe}
            />
          );
        }
        if (entity.type === "page" && entity.pageMeta) {
          return (
            <PagePreview
              key={`page-${entity.pathname}`}
              pathname={entity.pathname}
              pageMeta={entity.pageMeta}
              isMe={isMe}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
