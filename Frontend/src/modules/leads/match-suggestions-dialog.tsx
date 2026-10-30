"use client";

/**
 * Matching desk: suggest property matches for a lead
 * (analysis curtain → ranked results → confirm via PUT matchedPropertyIds).
 */

import * as React from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import {
  AlertCircleIcon,
  ExternalLinkIcon,
  FolderSearchIcon,
  Loader2Icon,
  ScanSearchIcon,
  SparklesIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { EmptyState } from "@/components/shared/empty-state";
import { LEAD_INTENT_LABELS, PROPERTY_TYPE_LABELS } from "@/constants";
import { cn } from "@/lib/utils";
import { toPersianDigits } from "@/lib/jalali";
import { PropertyType } from "@/types";
import type {
  Lead,
  LeadIntent,
  LeadMatchCandidate,
  LeadMatchResponse,
} from "@/types";
import * as leadService from "@/services/lead-service";
import { formatCompact } from "@/utils/format";

type Props = {
  lead: Lead | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (lead: Lead) => void;
};

const ANALYSIS_LINES = [
  "خواندن بودجه و قصد لید…",
  "تطبیق مناطق و معیارها…",
  "رتبه‌بندی فایل‌های هم‌خوان…",
] as const;

const CURTAIN_MIN_MS = 900;
const CURTAIN_STEP_MS = 380;

function normalizeMatchResponse(res: LeadMatchResponse): LeadMatchResponse {
  return {
    ...res,
    candidates: Array.isArray(res.candidates) ? res.candidates : [],
    criteria: res.criteria ?? ({} as LeadMatchResponse["criteria"]),
    meta: {
      scanned: res.meta?.scanned ?? 0,
      returned: res.meta?.returned ?? (Array.isArray(res.candidates) ? res.candidates.length : 0),
      engine: res.meta?.engine ?? "rules_v1",
      aiLatencyMs: res.meta?.aiLatencyMs,
      embedBonusApplied: res.meta?.embedBonusApplied,
      rejectCounts: res.meta?.rejectCounts,
      budgetScaleIssue: res.meta?.budgetScaleIssue,
      nearMisses: Array.isArray(res.meta?.nearMisses) ? res.meta.nearMisses : undefined,
    },
  };
}

export function MatchSuggestionsDialog({
  lead,
  open,
  onOpenChange,
  onSaved,
}: Props) {
  // Keep lead mounted through Sheet exit animation after parents clear it.
  const [displayLead, setDisplayLead] = React.useState(lead);

  React.useEffect(() => {
    if (lead) setDisplayLead(lead);
  }, [lead]);

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) setDisplayLead(null);
      }}
    >
      {displayLead ? (
        <MatchDeskContent
          key={displayLead.id}
          lead={displayLead}
          onOpenChange={onOpenChange}
          onSaved={onSaved}
        />
      ) : null}
    </Sheet>
  );
}

function MatchDeskContent({
  lead,
  onOpenChange,
  onSaved,
}: {
  lead: Lead;
  onOpenChange: (open: boolean) => void;
  onSaved?: (lead: Lead) => void;
}) {
  const reduceMotion = Boolean(useReducedMotion());
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [result, setResult] = React.useState<LeadMatchResponse | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [phase, setPhase] = React.useState<"analyzing" | "results">("analyzing");
  const [analysisStep, setAnalysisStep] = React.useState(0);
  const [reloadToken, setReloadToken] = React.useState(0);
  const openedAtRef = React.useRef(0);
  const fetchGenRef = React.useRef(0);
  const matchedIdsKey = (lead.matchedPropertyIds ?? []).join(",");

  React.useEffect(() => {
    const gen = ++fetchGenRef.current;
    openedAtRef.current = Date.now();
    setLoading(true);
    setError(null);
    // Keep prior result during reload so a cancelled/racing fetch cannot flash empty.
    setPhase("analyzing");
    setAnalysisStep(0);

    void leadService
      .suggestLeadMatches(lead.id, { limit: 20, includeAi: true })
      .then((res) => {
        if (gen !== fetchGenRef.current) return;
        const normalized = normalizeMatchResponse(res);
        setResult(normalized);
        const existing = new Set(lead.matchedPropertyIds ?? []);
        const pre = new Set<string>();
        for (const c of normalized.candidates) {
          if (existing.has(c.propertyId)) pre.add(c.propertyId);
        }
        setSelected(pre);
      })
      .catch((err) => {
        if (gen !== fetchGenRef.current) return;
        const message =
          err instanceof Error ? err.message : "خطا در دریافت پیشنهاد فایل";
        setError(message);
        setPhase("results");
        toast.error(message);
      })
      .finally(() => {
        if (gen === fetchGenRef.current) setLoading(false);
      });
  }, [lead.id, matchedIdsKey, reloadToken]);

  React.useEffect(() => {
    if (phase !== "analyzing") return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (reduceMotion) {
      timers.push(
        setTimeout(() => setAnalysisStep(ANALYSIS_LINES.length - 1), 0),
      );
    } else {
      for (let i = 1; i < ANALYSIS_LINES.length; i++) {
        timers.push(
          setTimeout(() => setAnalysisStep(i), CURTAIN_STEP_MS * i),
        );
      }
    }
    return () => timers.forEach(clearTimeout);
  }, [phase, reduceMotion]);

  React.useEffect(() => {
    // Leave analysis when we have a result, or when the request failed (error UI).
    if (phase !== "analyzing") return;
    if (!result && !error) return;
    const elapsed = Date.now() - openedAtRef.current;
    const wait = reduceMotion ? 0 : Math.max(0, CURTAIN_MIN_MS - elapsed);
    // Errors skip the curtain wait so the message appears promptly.
    const t = setTimeout(
      () => setPhase("results"),
      error && !result ? 0 : wait,
    );
    return () => clearTimeout(t);
  }, [phase, result, error, reduceMotion]);

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function persist(mode: "replace" | "merge") {
    setSaving(true);
    try {
      const chosen = Array.from(selected);
      const prev = lead.matchedPropertyIds ?? [];
      let matchedPropertyIds = chosen;
      if (mode === "merge") {
        matchedPropertyIds = Array.from(new Set([...prev, ...chosen]));
      } else if (result?.candidates.length) {
        // Keep prior matches that were not in this suggestion list.
        const shown = new Set(result.candidates.map((c) => c.propertyId));
        const kept = prev.filter((id) => !shown.has(id));
        matchedPropertyIds = Array.from(new Set([...kept, ...chosen]));
      }
      const updated = await leadService.updateLead(lead.id, {
        matchedPropertyIds,
      });
      toast.success(
        mode === "merge"
          ? "فایل‌های انتخابی به لید اضافه شد"
          : "فایل‌های منطبق ذخیره شد",
      );
      onSaved?.(updated);
      onOpenChange(false);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "خطا در ذخیره فایل‌های منطبق",
      );
    } finally {
      setSaving(false);
    }
  }

  const criteria = result?.criteria;
  const chips = buildCriteriaChips(lead, criteria);
  const showLlmBadge = Boolean(result?.meta?.engine?.includes("llm"));
  const scanned = result?.meta?.scanned ?? 0;
  const candidates = result?.candidates ?? [];
  const returned = result?.meta?.returned ?? candidates.length;
  const selectedCandidates = candidates.filter((c) => selected.has(c.propertyId));
  const showResults = phase === "results";
  const showError = showResults && error !== null && result === null;
  const showEmpty = showResults && result !== null && candidates.length === 0;
  const showList = showResults && result !== null && candidates.length > 0;
  const showCurtain = !showResults;
  const progress =
    phase === "analyzing"
      ? reduceMotion
        ? loading
          ? 0.55
          : 1
        : Math.min(
            0.92,
            (analysisStep + 1) / ANALYSIS_LINES.length + (result || error ? 0.12 : 0),
          )
      : 1;

  return (
    <SheetContent
      side="bottom"
      showCloseButton
      // Sheet defaults include data-[side=bottom]:h-auto (higher specificity than
      // plain h-*). Override that variant so flex-1 body gets real height.
      className="flex max-h-[92dvh] w-full flex-col gap-0 overflow-hidden rounded-t-2xl border-t p-0 data-[side=bottom]:h-[min(92dvh,920px)] sm:mx-auto sm:max-w-4xl"
      aria-busy={loading || phase === "analyzing"}
    >
      <SheetHeader className="shrink-0 border-b border-border/60 bg-muted/20 px-5 pb-4 pt-5 pe-14 text-start">
        <div className="flex flex-wrap items-center gap-2">
          <SheetTitle className="font-heading text-lg tracking-tight">
            میز پیشنهاد فایل
          </SheetTitle>
          <Badge
            variant="outline"
            className="flex items-center gap-1 border-primary/30 bg-primary/10 text-[11px] font-normal text-primary"
          >
            <SparklesIcon className="size-3" />
            تحلیل هوشمند فعال
          </Badge>
        </div>
        <SheetDescription className="text-start">
          پیشنهادها تا تأیید شما روی لید ذخیره نمی‌شوند.
        </SheetDescription>
        {chips.length ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-md bg-background px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-foreground/10"
              >
                {chip}
              </span>
            ))}
          </div>
        ) : null}
      </SheetHeader>

      {/* In-flow body (not absolute) so content always contributes height and cannot clip to 0. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {showCurtain ? (
          <div
            key="curtain"
            role="status"
            aria-live="polite"
            className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-6 py-10"
          >
            <AnalysisCurtain
              step={analysisStep}
              progress={progress}
              reduceMotion={reduceMotion}
            />
          </div>
        ) : null}

        {showError ? (
          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-3">
            <EmptyState
              icon={AlertCircleIcon}
              title="دریافت پیشنهادها ناموفق بود"
              description={error}
              className="py-16"
              action={
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setReloadToken((n) => n + 1)}
                >
                  تلاش مجدد
                </Button>
              }
            />
          </div>
        ) : null}

        {showEmpty ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-3">
            <p className="shrink-0 px-2 pb-2 pt-4 text-sm text-muted-foreground">
              نتیجه‌ای برای این معیارها برنگشت.
            </p>
            {result?.meta?.budgetScaleIssue ? (
              <p
                role="status"
                className="mx-2 mb-2 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-950 dark:text-amber-100"
              >
                {result.meta.budgetScaleIssue}
              </p>
            ) : null}
            <EmptyState
              icon={FolderSearchIcon}
              title="فایل هم‌خوانی پیدا نشد"
              description={emptyHint(
                lead,
                criteria,
                result?.meta?.rejectCounts,
                result?.meta?.nearMisses,
              )}
              className="py-16"
            />
          </div>
        ) : null}

        {showList ? (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="shrink-0 flex items-center justify-between px-5 pb-2 pt-4">
              <p className="font-heading text-sm font-medium text-foreground">
                {toPersianDigits(returned)} فایل از{" "}
                {toPersianDigits(scanned)} هم‌خوان؛ Top را برجسته کردیم
              </p>
              {result?.meta?.engine === "rules_v1+llm" ? (
                <Badge
                  variant="outline"
                  className="flex items-center gap-1 border-primary/30 bg-primary/10 text-primary text-[11px]"
                >
                  <SparklesIcon className="size-3" />
                  تحلیل هوش مصنوعی
                </Badge>
              ) : null}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-3 pb-3 pe-2 ps-3">
              <ul className="space-y-1.5" role="list">
                {candidates.map((c, index) => (
                  <CandidateRow
                    key={c.propertyId}
                    candidate={c}
                    rank={index + 1}
                    checked={selected.has(c.propertyId)}
                    onCheckedChange={(v) => toggle(c.propertyId, v)}
                    highlight={index === 0}
                    reduceMotion={reduceMotion}
                    delay={index * 0.045}
                  />
                ))}
              </ul>
            </div>
          </div>
        ) : null}

        {/* Defensive: never leave the middle pane empty. */}
        {showResults && !showError && !showEmpty && !showList ? (
          <div className="flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-3">
            <EmptyState
              icon={FolderSearchIcon}
              title="در حال آماده‌سازی نتایج"
              description="اگر این پیام ماند، میز را ببندید و دوباره «پیشنهاد فایل» را باز کنید."
              className="py-16"
            />
          </div>
        ) : null}
      </div>

      <SheetFooter className="mt-0 shrink-0 border-t border-border/60 bg-background px-4 py-3">
        {selectedCandidates.length > 0 ? (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {selectedCandidates.map((c) => (
              <button
                key={c.propertyId}
                type="button"
                onClick={() => toggle(c.propertyId, false)}
                className="rounded-md bg-primary/8 px-2 py-0.5 text-[11px] text-primary ring-1 ring-primary/20 transition-colors hover:bg-primary/15"
                aria-label={`حذف ${c.code} از انتخاب`}
              >
                {c.code}
                <span className="ms-1 opacity-60">×</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={saving}
            onClick={() => onOpenChange(false)}
          >
            انصراف
          </Button>
          <div className="flex flex-wrap justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={saving || !showList || selected.size === 0}
              onClick={() => void persist("merge")}
            >
              افزودن به قبلی
            </Button>
            <Button
              type="button"
              disabled={saving || !showList || selected.size === 0}
              onClick={() => void persist("replace")}
            >
              {saving ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : null}
              ثبت روی لید
            </Button>
          </div>
        </div>
      </SheetFooter>
    </SheetContent>
  );
}

function AnalysisCurtain({
  step,
  progress,
  reduceMotion,
}: {
  step: number;
  progress: number;
  reduceMotion: boolean;
}) {
  return (
    <div className="mx-auto w-full max-w-md space-y-8">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <ScanSearchIcon className="size-5" aria-hidden />
        </div>
        <p className="font-heading text-base font-medium tracking-tight">
          در حال تحلیل هم‌خوانی
        </p>
        <p className="text-xs text-muted-foreground">
          معیارهای لید با موجودی فایل‌ها سنجیده می‌شود
        </p>
      </div>

      <div
        className="h-1 overflow-hidden rounded-full bg-foreground/8"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress * 100)}
        aria-label="پیشرفت تحلیل"
      >
        <motion.div
          className="h-full origin-right rounded-full bg-primary"
          initial={false}
          animate={{ scaleX: progress }}
          transition={
            reduceMotion
              ? { duration: 0.2 }
              : { type: "spring", stiffness: 120, damping: 24 }
          }
          style={{ transformOrigin: "right center" }}
        />
      </div>

      <ul className="space-y-2.5" aria-live="polite">
        {ANALYSIS_LINES.map((line, i) => {
          const active = i === step;
          const done = i < step;
          return (
            <li
              key={line}
              className={cn(
                "flex items-center gap-2.5 text-sm transition-colors duration-300",
                active
                  ? "text-foreground"
                  : done
                    ? "text-muted-foreground"
                    : "text-muted-foreground/45",
              )}
            >
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  active
                    ? "bg-primary"
                    : done
                      ? "bg-primary/40"
                      : "bg-foreground/15",
                )}
                aria-hidden
              />
              <span className={cn(active && "font-medium")}>{line}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function CandidateRow({
  candidate: c,
  rank,
  checked,
  onCheckedChange,
  highlight,
  reduceMotion,
  delay,
}: {
  candidate: LeadMatchCandidate;
  rank: number;
  checked: boolean;
  onCheckedChange: (v: boolean) => void;
  highlight?: boolean;
  reduceMotion: boolean;
  delay: number;
}) {
  const priceLabel =
    c.dealType === "RENT"
      ? [
          c.mortgage ? `رهن ${formatCompact(c.mortgage)}` : null,
          c.rent ? `اجاره ${formatCompact(c.rent)}` : null,
        ]
          .filter(Boolean)
          .join(" · ") || "—"
      : c.price
        ? formatCompact(c.price)
        : "—";

  const location = c.district || c.city || null;
  const reasons = (c.reasons ?? []).slice(0, 3);
  const cautions = c.cautions ?? [];

  const isOfficeCandidate = c.propertyType === "OFFICE";
  const isNoRoomCandidate =
    c.propertyType === "LAND" ||
    c.propertyType === "SHOP" ||
    c.propertyType === "OLD_BUILDING";

  const roomsLabel =
    c.rooms && !isNoRoomCandidate
      ? isOfficeCandidate
        ? `${toPersianDigits(c.rooms)} اتاق`
        : `${toPersianDigits(c.rooms)} خواب`
      : null;

  return (
    <motion.li
      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: reduceMotion ? 0.12 : 0.35,
        delay: reduceMotion ? 0 : delay,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      <label
        className={cn(
          "flex cursor-pointer gap-3 rounded-xl px-3 py-3 transition-colors",
          "ring-1 ring-foreground/8 hover:bg-muted/35",
          highlight && "bg-primary/[0.04] ring-primary/25",
          checked && !highlight && "bg-muted/25",
        )}
      >
        <div className="flex shrink-0 flex-col items-center gap-2 pt-0.5">
          <span
            className={cn(
              "flex size-6 items-center justify-center rounded-md text-[11px] font-medium tabular-nums",
              highlight
                ? "bg-primary text-primary-foreground"
                : "bg-muted text-muted-foreground",
            )}
          >
            {toPersianDigits(rank)}
          </span>
          <Checkbox
            checked={checked}
            onCheckedChange={(v) => onCheckedChange(Boolean(v))}
            aria-label={`انتخاب فایل ${c.code}`}
          />
        </div>

        <ScoreRing
          score={c.score}
          reduceMotion={reduceMotion}
          delay={delay}
        />

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="font-heading text-sm font-semibold tracking-tight">
              {c.title || "بدون عنوان"}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">
              {c.code}
            </span>
            <Link
              href={`/properties/${c.propertyId}`}
              className="inline-flex items-center gap-0.5 text-[11px] text-primary hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              مشاهده
              <ExternalLinkIcon className="size-3" />
            </Link>
          </div>

          <p className="text-xs text-muted-foreground">
            {[
              location,
              c.area ? `${toPersianDigits(c.area)} متر` : null,
              roomsLabel,
              priceLabel,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>

          {reasons.length ? (
            <ul className="space-y-0.5 pt-0.5">
              {reasons.map((r) => (
                <li
                  key={r}
                  className="text-[12px] leading-relaxed text-foreground/80 before:me-1.5 before:text-muted-foreground/50 before:content-['·']"
                >
                  {r}
                </li>
              ))}
            </ul>
          ) : null}

          {cautions.length ? (
            <p className="text-[11px] leading-relaxed text-muted-foreground/80">
              {cautions.join(" · ")}
            </p>
          ) : null}
        </div>
      </label>
    </motion.li>
  );
}

function ScoreRing({
  score,
  reduceMotion,
  delay,
}: {
  score: number;
  reduceMotion: boolean;
  delay: number;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const progress = useMotionValue(reduceMotion ? clamped : 0);
  const dashOffset = useTransform(
    progress,
    (v) => circumference * (1 - v / 100),
  );
  const [display, setDisplay] = React.useState(
    reduceMotion ? clamped : 0,
  );

  useMotionValueEvent(progress, "change", (v) => {
    setDisplay(Math.round(v));
  });

  React.useEffect(() => {
    if (reduceMotion) {
      progress.set(clamped);
      return;
    }
    const controls = animate(progress, clamped, {
      duration: 0.85,
      delay,
      ease: [0.22, 1, 0.36, 1],
    });
    return () => controls.stop();
  }, [clamped, delay, progress, reduceMotion]);

  return (
    <div
      className="relative size-11 shrink-0"
      aria-label={`امتیاز ${toPersianDigits(clamped)}`}
    >
      <svg viewBox="0 0 44 44" className="-rotate-90 size-11" aria-hidden>
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          className="stroke-foreground/8"
          strokeWidth="3.5"
        />
        <motion.circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          className="stroke-primary"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          style={{ strokeDashoffset: dashOffset }}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-heading text-[11px] font-semibold tabular-nums">
        {toPersianDigits(display)}
      </span>
    </div>
  );
}

function buildCriteriaChips(
  lead: Lead | null,
  criteria: LeadMatchResponse["criteria"] | undefined,
): string[] {
  const chips: string[] = [];
  const intent = (criteria?.intent ?? lead?.intent) as
    | LeadIntent
    | string
    | undefined;
  if (intent && intent in LEAD_INTENT_LABELS) {
    chips.push(LEAD_INTENT_LABELS[intent as LeadIntent]);
  } else if (intent) {
    chips.push(String(intent));
  }

  const types = (criteria?.propertyTypes?.length
    ? criteria.propertyTypes
    : (lead?.propertyTypes ?? [])) as PropertyType[];
  if (types.length) {
    chips.push(
      types
        .map((t) => PROPERTY_TYPE_LABELS[t] || String(t))
        .join("، "),
    );
  }

  const areas = criteria?.preferredAreas?.length
    ? criteria.preferredAreas
    : (lead?.preferredAreas ?? []);
  if (areas.length) {
    chips.push(areas.slice(0, 3).join("، "));
  }

  const budget = formatBudgetChip(lead, criteria);
  if (budget) chips.push(budget);

  const areaMin = criteria?.areaMin ?? lead?.areaMin;
  const areaMax = criteria?.areaMax ?? lead?.areaMax;
  if (areaMin != null && areaMax != null) {
    chips.push(`متراژ ${toPersianDigits(areaMin)} تا ${toPersianDigits(areaMax)} م²`);
  } else if (areaMax != null) {
    chips.push(`متراژ تا ${toPersianDigits(areaMax)} م²`);
  } else if (areaMin != null) {
    chips.push(`متراژ از ${toPersianDigits(areaMin)} م²`);
  }

  const isOffice = types.includes(PropertyType.OFFICE);
  const isWithoutRooms = types.some((t) =>
    (
      [
        PropertyType.LAND,
        PropertyType.SHOP,
        PropertyType.OLD_BUILDING,
      ] as PropertyType[]
    ).includes(t),
  );

  const roomsMin = criteria?.roomsMin ?? lead?.roomsMin;
  if (roomsMin != null && !isWithoutRooms) {
    if (isOffice) {
      chips.push(
        roomsMin === 0
          ? "فلت / سالن یکپارچه"
          : `حداقل ${toPersianDigits(roomsMin)} اتاق`,
      );
    } else {
      chips.push(
        roomsMin === 0 ? "سوئیت" : `حداقل ${toPersianDigits(roomsMin)} خواب`,
      );
    }
  }

  return chips;
}

function formatBudgetChip(
  lead: Lead | null,
  criteria: LeadMatchResponse["criteria"] | undefined,
): string | null {
  const intent = criteria?.intent ?? lead?.intent;
  if (intent === "RENT" || intent === "اجاره") {
    const rent = criteria?.rentMax ?? lead?.rentMax;
    const mortgage = criteria?.mortgageMax ?? lead?.mortgageMax;
    const parts = [
      mortgage ? `رهن تا ${formatCompact(mortgage)}` : null,
      rent ? `اجاره تا ${formatCompact(rent)}` : null,
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  }
  const min = criteria?.budgetMin ?? lead?.budgetMin;
  const max = criteria?.budgetMax ?? lead?.budgetMax;
  if (min && max) return `بودجه ${formatCompact(min)} – ${formatCompact(max)}`;
  if (max) return `بودجه تا ${formatCompact(max)}`;
  if (min) return `بودجه از ${formatCompact(min)}`;
  return null;
}

function emptyHint(
  lead: Lead | null,
  criteria: LeadMatchResponse["criteria"] | undefined,
  rejectCounts?: LeadMatchResponse["meta"]["rejectCounts"],
  nearMisses?: LeadMatchResponse["meta"]["nearMisses"],
): string {
  const areas = criteria?.preferredAreas?.length
    ? criteria.preferredAreas
    : (lead?.preferredAreas ?? []);
  const areaNote = areas.length
    ? `مناطق «${areas.slice(0, 2).join("، ")}»`
    : "مناطق ترجیحی";

  const blockers: string[] = [];
  const types = (criteria?.propertyTypes?.length
    ? criteria.propertyTypes
    : (lead?.propertyTypes ?? [])) as PropertyType[];
  if (types.length) {
    const typeNames = types
      .slice(0, 2)
      .map((t) => PROPERTY_TYPE_LABELS[t] || String(t));
    blockers.push(`نوع ${typeNames.join("، ")}`);
  }
  const isOffice = types.includes(PropertyType.OFFICE);
  const isWithoutRooms = types.some((t) =>
    (
      [
        PropertyType.LAND,
        PropertyType.SHOP,
        PropertyType.OLD_BUILDING,
      ] as PropertyType[]
    ).includes(t),
  );

  const roomsMin = criteria?.roomsMin ?? lead?.roomsMin;
  if (roomsMin != null && roomsMin > 0 && !isWithoutRooms) {
    blockers.push(
      isOffice
        ? `حداقل ${toPersianDigits(roomsMin)} اتاق`
        : `حداقل ${toPersianDigits(roomsMin)} خواب`,
    );
  }
  const areaMin = criteria?.areaMin ?? lead?.areaMin;
  const areaMax = criteria?.areaMax ?? lead?.areaMax;
  if (areaMin != null || areaMax != null) {
    if (areaMin != null && areaMax != null) {
      blockers.push(
        `متراژ ${toPersianDigits(areaMin)}–${toPersianDigits(areaMax)}`,
      );
    } else if (areaMax != null) {
      blockers.push(`متراژ تا ${toPersianDigits(areaMax)}`);
    } else if (areaMin != null) {
      blockers.push(`متراژ از ${toPersianDigits(areaMin)}`);
    }
  }

  const topReject = topRejectLabel(rejectCounts);
  const rejectNote = topReject
    ? ` بیشترین رد از نمونهٔ بررسی‌شده: ${topReject}.`
    : "";
  const criteriaNote = blockers.length
    ? ` معیارهای سخت: ${blockers.join(" · ")}.`
    : "";
  const nearNote = nearMissHint(nearMisses);

  const adjustFactors = [
    "بودجه",
    !isWithoutRooms ? (isOffice ? "تعداد اتاق" : "خواب") : null,
    "متراژ",
  ]
    .filter(Boolean)
    .join("، ");

  return `با بودجه و ${areaNote} فایلی در وضعیت قابل‌پیشنهاد پیدا نشد.${criteriaNote}${rejectNote}${nearNote} ${adjustFactors} را بازتر کنید، یا فایل‌های رزرو را در فیلترها بررسی کنید.`;
}

function nearMissHint(
  nearMisses: LeadMatchResponse["meta"]["nearMisses"] | undefined,
): string {
  if (!nearMisses?.length) return "";
  const codes = nearMisses
    .slice(0, 3)
    .map((m) => m.code || m.title)
    .filter(Boolean);
  if (!codes.length) return "";
  const reason = nearMisses[0]?.rejectReason;
  const reasonLabel =
    reason === "type"
      ? "نوع ملک"
      : reason === "rooms"
        ? "حداقل خواب"
        : reason === "size"
          ? "متراژ"
          : "معیار سخت";
  return ` نزدیک‌ترین فایل‌ها در همین محدوده (رد به‌خاطر ${reasonLabel}): ${codes.join("، ")}.`;
}

function topRejectLabel(
  counts: LeadMatchResponse["meta"]["rejectCounts"] | undefined,
): string | null {
  if (!counts || !counts.examined) return null;
  const entries: { key: string; n: number; label: string }[] = [
    { key: "rooms", n: counts.rooms ?? 0, label: "حداقل خواب" },
    { key: "size", n: counts.size ?? 0, label: "متراژ" },
    { key: "budget", n: counts.budget ?? 0, label: "بودجه" },
    { key: "area", n: counts.area ?? 0, label: "محله" },
    { key: "type", n: counts.type ?? 0, label: "نوع ملک" },
  ];
  entries.sort((a, b) => b.n - a.n);
  if (!entries[0] || entries[0].n <= 0) return null;
  return `${entries[0].label} (${toPersianDigits(entries[0].n)} فایل)`;
}
