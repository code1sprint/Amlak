"use client";

/**
 * AMLAK CRM — Staff assistant chat body (drawer + dedicated page).
 */

import * as React from "react";
import Link from "next/link";
import {
  BotIcon,
  BrainCircuitIcon,
  CheckIcon,
  CopyIcon,
  HistoryIcon,
  Loader2Icon,
  MenuIcon,
  MessageSquareIcon,
  PanelRightIcon,
  PlusIcon,
  SearchIcon,
  SendIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react";
import { toast } from "sonner";
import { useAgency } from "@/components/agency-provider";

import { ActionProposalCard } from "@/components/assistant/action-proposal-card";
import { MarkdownMessage } from "@/components/assistant/markdown-message";
import {
  formatStreamEventLabel,
  LiveExecutionPipeline,
} from "@/components/assistant/live-execution-pipeline";
import {
  getEffectiveToolCalls,
  ToolCallsTrace,
} from "@/components/assistant/tool-call-trace";
import { EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import {
  Bubble,
  BubbleContent,
} from "@/components/ui/bubble";
import {
  ChatBubble,
  ChatBubbleTimestamp,
} from "@/components/ui/chat-bubble";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import { cn } from "@/lib/utils";
import * as assistant from "@/services/assistant-service";
import type {
  AssistantMessage,
  AssistantStreamEvent,
  AssistantThread,
} from "@/services/assistant-service";
import { formatRelativeTime } from "@/utils/format";

export type AssistantPanelVariant = "drawer" | "page";

async function copyMessageText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("متن کپی شد");
    return true;
  } catch {
    toast.error("کپی انجام نشد. دسترسی کلیپ‌بورد را بررسی کنید.");
    return false;
  }
}

function CopyMessageButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(id);
  }, [copied]);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      className="size-6 shrink-0 text-muted-foreground opacity-70 transition-opacity hover:text-foreground hover:opacity-100"
      aria-label={copied ? "کپی شد" : "کپی متن"}
      title={copied ? "کپی شد" : "کپی متن"}
      onClick={() => {
        void copyMessageText(text).then((ok) => {
          if (ok) setCopied(true);
        });
      }}
    >
      {copied ? <CheckIcon className="size-3.5" /> : <CopyIcon className="size-3.5" />}
    </Button>
  );
}

function parseMessageContent(raw: string): { reasoning?: string; content: string } {
  if (!raw) return { content: "" };
  const match = raw.match(/<think>([\s\S]*?)<\/think>/i);
  if (match) {
    const reasoning = match[1].trim();
    const content = raw.replace(/<think>[\s\S]*?<\/think>/i, "").trim();
    if (!content && reasoning) {
      return { reasoning, content: reasoning };
    }
    return { reasoning, content };
  }
  const unclosed = raw.match(/^<think>([\s\S]*)$/i);
  if (unclosed) {
    return { content: unclosed[1].trim() };
  }
  return { content: raw };
}

function ReasoningRow({
  text,
  defaultOpen = false,
}: {
  text: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = React.useState(defaultOpen);

  if (!text) return null;

  return (
    <div className="mb-2 w-full min-w-0 max-w-full overflow-hidden">
      <Trace>
        <TraceCollapsible open={open} onOpenChange={setOpen}>
          <TraceCollapsibleTrigger className="p-1 -mx-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <TraceLine>
              <TraceIcon>
                <BrainCircuitIcon className="size-3.5 text-primary/80" />
              </TraceIcon>
              <TraceTitle className="text-xs">فرایند تفکر دستیار</TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>
          <TraceCollapsibleContent className="mt-1.5 whitespace-pre-wrap break-words rounded-lg border border-border/40 bg-background/60 p-2.5 text-xs leading-relaxed text-muted-foreground max-w-full overflow-x-auto">
            {text}
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    </div>
  );
}

export function AssistantPanel({
  variant = "drawer",
}: {
  variant?: AssistantPanelVariant;
}) {
  const { agency } = useAgency();
  const assistantTitle = `دستیار هوشمند ${agency.shortName || agency.name}`;
  const [threads, setThreads] = React.useState<AssistantThread[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<AssistantMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [streamEvents, setStreamEvents] = React.useState<AssistantStreamEvent[]>([]);
  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingMsgs, setLoadingMsgs] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = React.useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const inputRef = React.useRef<HTMLTextAreaElement>(null);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const isPage = variant === "page";

  const activeThread = React.useMemo(
    () => threads.find((t) => t.id === activeId),
    [threads, activeId],
  );

  const filteredThreads = React.useMemo(() => {
    if (!searchQuery.trim()) return threads;
    const q = searchQuery.trim().toLowerCase();
    return threads.filter((t) =>
      (t.title || "بدون عنوان").toLowerCase().includes(q),
    );
  }, [threads, searchQuery]);

  const refreshThreads = React.useCallback(async () => {
    try {
      const list = await assistant.listThreads();
      setThreads(list);
      return list;
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "بارگذاری گفتگوها ناموفق بود");
      return [] as AssistantThread[];
    }
  }, []);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoadingList(true);
      const list = await refreshThreads();
      if (!cancelled && list.length > 0) {
        setActiveId((prev) => prev ?? list[0].id);
      }
      if (!cancelled) setLoadingList(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshThreads]);

  React.useEffect(() => {
    let cancelled = false;
    if (!activeId) {
      queueMicrotask(() => {
        if (!cancelled) setMessages([]);
      });
      return () => {
        cancelled = true;
      };
    }
    (async () => {
      setLoadingMsgs(true);
      try {
        const msgs = await assistant.listMessages(activeId);
        if (!cancelled) setMessages(msgs);
      } catch (e) {
        if (!cancelled) {
          toast.error(e instanceof Error ? e.message : "بارگذاری پیام‌ها ناموفق بود");
        }
      } finally {
        if (!cancelled) setLoadingMsgs(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeId]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function handleNewThread() {
    try {
      const th = await assistant.createThread();
      await refreshThreads();
      setActiveId(th.id);
      setMessages([]);
      setMobileHistoryOpen(false);
      setTimeout(() => inputRef.current?.focus(), 80);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ساخت گفتگو ناموفق بود");
    }
  }

  React.useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [input]);

  function handleSelectThread(threadId: string) {
    setActiveId(threadId);
    setMobileHistoryOpen(false);
  }

  async function handleSend(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    let threadId = activeId;
    if (!threadId) {
      try {
        const th = await assistant.createThread(text.slice(0, 60));
        threadId = th.id;
        setActiveId(th.id);
        await refreshThreads();
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "ساخت گفتگو ناموفق بود");
        return;
      }
    }

    setInput("");
    setStreamEvents([{ type: "status", message: "در حال تحلیل درخواست…" }]);
    setSending(true);
    const optimistic: AssistantMessage = {
      id: `tmp-${Date.now()}`,
      threadId,
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await assistant.sendMessageStream(threadId, text, (ev) => {
        if (ev.type === "status" || ev.type === "tool") {
          setStreamEvents((prev) => [...prev, ev]);
        }
      });
      setMessages((prev) => {
        const withoutTmp = prev.filter((m) => m.id !== optimistic.id);
        return [...withoutTmp, res.userMessage, res.assistantMessage];
      });
      void refreshThreads();
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "ارسال پیام ناموفق بود";
      const isCredit =
        rawMsg.includes("اعتبار") ||
        rawMsg.toLowerCase().includes("credit") ||
        rawMsg.toLowerCase().includes("exhaust");

      if (isCredit) {
        const errorNotice: AssistantMessage = {
          id: `err-${Date.now()}`,
          threadId,
          role: "assistant",
          content:
            "⚠️ **اعتبار مالی حساب هوش مصنوعی به پایان رسیده است.**\n\nبرای ادامه کار با دستیار هوشمند، لازم است حساب کاربری در AvalAI شارژ شود. در صورت داشتن دسترسی مدیریت، می‌توانید از منوی **پایش هوش مصنوعی** وضعیت موجودی را بررسی و حساب را شارژ فرمایید.",
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errorNotice]);
        toast.error("اعتبار هوش مصنوعی به پایان رسیده است. لطفاً نسبت به شارژ حساب اقدام نمایید.", {
          duration: 6000,
        });
      } else {
        setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
        toast.error(rawMsg);
      }
    } finally {
      setSending(false);
      setStreamEvents([]);
    }
  }

  const conversationHistoryContent = (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-card">
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-3 py-2.5">
        <div className="flex items-center gap-1.5">
          <HistoryIcon className="size-4 text-primary" />
          <span className="text-xs font-semibold text-foreground">تاریخچه گفتگوها</span>
          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
            {threads.length}
          </span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-7 gap-1 px-2 text-xs"
          onClick={handleNewThread}
        >
          <PlusIcon className="size-3.5" />
          <span>جدید</span>
        </Button>
      </div>

      {/* Search Bar */}
      <div className="shrink-0 border-b border-border/50 p-2">
        <div className="relative flex items-center">
          <SearchIcon className="pointer-events-none absolute right-2.5 size-3.5 text-muted-foreground" />
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="جستجو در گفتگوها…"
            className="h-8 w-full rounded-lg border border-border/70 bg-background pe-7 ps-8 text-xs text-foreground placeholder:text-muted-foreground outline-none focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute left-2.5 text-muted-foreground hover:text-foreground"
              aria-label="پاک کردن جستجو"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Threads list */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2 space-y-1">
        {loadingList ? (
          <div className="flex flex-col items-center justify-center py-8 text-xs text-muted-foreground gap-2">
            <Loader2Icon className="size-4 animate-spin text-primary" />
            <span>در حال بارگذاری گفتگوها…</span>
          </div>
        ) : filteredThreads.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center text-xs text-muted-foreground px-4">
            <p className="leading-relaxed">
              {searchQuery ? "گفتگویی با این عنوان یافت نشد" : "هنوز گفتگویی ثبت نشده است"}
            </p>
            {!searchQuery && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="mt-3 text-xs gap-1"
                onClick={handleNewThread}
              >
                <PlusIcon className="size-3.5" />
                شروع گفتگوی جدید
              </Button>
            )}
          </div>
        ) : (
          filteredThreads.map((th) => {
            const isActive = activeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => handleSelectThread(th.id)}
                className={cn(
                  "group relative flex w-full flex-col gap-1 rounded-xl px-2.5 py-2 text-right transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary font-medium dark:bg-primary/15 dark:text-primary-foreground"
                    : "text-foreground/80 hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="line-clamp-1 text-xs font-medium">
                    {th.title || "بدون عنوان"}
                  </span>
                  {isActive ? (
                    <span className="size-1.5 rounded-full bg-primary shrink-0" />
                  ) : null}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                  <MessageSquareIcon className="size-3 shrink-0 opacity-60" />
                  <span>{formatRelativeTime(th.updatedAt)}</span>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );

  const drawerThreadList = (
    <>
      {loadingList ? (
        <p className="px-2 py-1 text-center text-xs text-muted-foreground">در حال بارگذاری…</p>
      ) : threads.length === 0 ? (
        <p className="px-2 py-1 text-center text-xs text-muted-foreground">هنوز گفتگویی نیست</p>
      ) : (
        threads.map((th) => (
          <button
            key={th.id}
            type="button"
            onClick={() => setActiveId(th.id)}
            className={cn(
              "max-w-[10rem] shrink-0 truncate rounded-lg px-2.5 py-1 text-xs transition-colors",
              activeId === th.id
                ? "bg-primary text-primary-foreground font-medium shadow-xs"
                : "bg-background border border-border/60 text-muted-foreground hover:bg-muted hover:text-foreground",
            )}
            title={th.title || "بدون عنوان"}
          >
            {th.title || "بدون عنوان"}
          </button>
        ))
      )}
    </>
  );

  const chatBody = (
    <>
      {/* Chat header - shown only in dedicated page mode since drawer has its own DrawerHeader */}
      {isPage && (
        <div className="flex shrink-0 items-center justify-between border-b border-border/60 bg-card px-3 py-2 sm:px-4 sm:py-2.5">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            {/* Mobile hamburger menu button */}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setMobileHistoryOpen(true)}
              className="flex lg:hidden items-center gap-1.5 h-10 px-2.5 rounded-lg text-foreground/80 hover:text-foreground hover:bg-muted/80 active:scale-95 transition"
              aria-label="تاریخچه گفتگوها"
            >
              <MenuIcon className="size-4.5" />
              <span className="text-xs font-medium">تاریخچه</span>
            </Button>

            {/* Desktop sidebar toggle button */}
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              className="hidden lg:flex size-8 text-muted-foreground hover:text-foreground hover:bg-muted/80"
              title={sidebarCollapsed ? "نمایش تاریخچه گفتگوها" : "پنهان‌سازی تاریخچه گفتگوها"}
              aria-label={sidebarCollapsed ? "نمایش تاریخچه گفتگوها" : "پنهان‌سازی تاریخچه گفتگوها"}
            >
              <PanelRightIcon className="size-4" />
            </Button>

            <div className="flex items-center gap-2 min-w-0">
              <div className="flex size-7 sm:size-7.5 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <BotIcon className="size-4" />
              </div>
              <div className="min-w-0">
                <span className="block truncate text-xs sm:text-sm font-semibold text-foreground">
                  {activeThread?.title || assistantTitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleNewThread}
              className="md:h-8 gap-1 px-2 sm:px-2.5 text-xs text-primary hover:text-primary hover:bg-primary/10"
              title="گفتگوی جدید"
            >
              <PlusIcon className="size-3.5" />
              <span className="hidden sm:inline">گفتگوی جدید</span>
            </Button>

            <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="hidden xs:inline">آنلاین</span>
            </span>
          </div>
        </div>
      )}

      {/* Messages viewport */}
      <div className="min-h-0 min-w-0 flex-1 w-full max-w-full space-y-3.5 overflow-y-auto overflow-x-hidden px-3.5 py-3.5 sm:px-4 sm:py-4 overscroll-contain">
        {loadingMsgs ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-6 sm:py-10 text-center">
            <EmptyState
              icon={BotIcon}
              title={assistantTitle}
              description="می‌توانید درباره لیدها، املاک، قراردادها، گزارش‌ها و عملکرد مشاوران از من سؤال بپرسید."
            />
            <div className="mt-4 flex flex-wrap justify-center gap-1.5 sm:gap-2 max-w-lg px-2">
              {[
                "وضعیت لیدهای جدید امروز",
                "املاک فروشی با قیمت مناسب در اردبیل",
                "پیگیری‌های سررسیدشده این هفته",
                "گزارش عملکرد معاملات اخیر",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => {
                    setInput(suggestion);
                    inputRef.current?.focus();
                  }}
                  className="rounded-full border border-border/70 bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-foreground active:scale-95"
                >
                  <SparklesIcon className="inline size-3 me-1 text-primary/70" />
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => {
            const { reasoning, content: cleanContent } =
              m.role !== "user"
                ? parseMessageContent(m.content)
                : { content: m.content, reasoning: undefined };

            const isUser = m.role === "user";

            return isUser ? (
              <ChatBubble
                key={m.id}
                variant="sent"
                className="max-w-[85%] sm:max-w-[78%] min-w-0 transition-all duration-200"
              >
                <div className="flex flex-col gap-1 max-w-full min-w-0 items-end">
                  <Bubble
                    variant="sent"
                    align="end"
                    className="p-3 text-xs sm:text-sm leading-relaxed max-w-full break-words"
                  >
                    <BubbleContent className="whitespace-pre-wrap break-words min-w-0 max-w-full">
                      {m.content}
                    </BubbleContent>
                  </Bubble>
                  {m.createdAt ? (
                    <ChatBubbleTimestamp
                      timestamp={formatRelativeTime(m.createdAt)}
                      className="px-1 text-[10px]"
                    />
                  ) : null}
                </div>
              </ChatBubble>
            ) : (
              <ChatBubble
                key={m.id}
                variant="received"
                className="max-w-[94%] sm:max-w-[88%] min-w-0 transition-all duration-200"
              >
                <div className="size-8 rounded-full border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
                  <BotIcon className="size-4 text-primary" />
                </div>
                <div className="flex flex-col gap-1 max-w-full min-w-0 items-start flex-1 overflow-hidden">
                  <Bubble
                    variant="received"
                    align="start"
                    className="p-3.5 text-xs sm:text-sm leading-relaxed max-w-full w-full bg-card text-card-foreground border border-border/80 shadow-xs overflow-hidden"
                  >
                    <div className="flex items-center justify-between gap-2 mb-2 pb-1.5 border-b border-border/40 w-full min-w-0">
                      <span className="text-[11px] font-bold text-primary truncate">
                        {assistantTitle}
                      </span>
                      {m.model ? (
                        <span className="text-[10px] font-mono text-muted-foreground/70 truncate">
                          {m.model}
                        </span>
                      ) : null}
                    </div>

                    <BubbleContent className="min-w-0 max-w-full break-words space-y-2.5 overflow-hidden">
                      {(() => {
                        const effectiveCalls = getEffectiveToolCalls(m.toolCalls, m.citations);
                        return effectiveCalls.length > 0 ? (
                          <ToolCallsTrace calls={effectiveCalls} />
                        ) : null;
                      })()}
                      {reasoning ? <ReasoningRow text={reasoning} /> : null}
                      <MarkdownMessage content={cleanContent || "پاسخ آماده شد."} />
                      {m.citations && m.citations.length > 0 ? (
                        <ul className="mt-2 space-y-1 border-t border-border/40 pt-2 text-xs">
                          {m.citations.map((c) => (
                            <li key={`${c.entityType}-${c.entityId}`}>
                              <Link
                                href={c.href}
                                className="text-xs text-primary underline-offset-2 hover:underline"
                              >
                                🔗 {c.label || c.entityId}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                      {m.actions && m.actions.length > 0 ? (
                        <div className="mt-2.5 space-y-2 border-t border-border/40 pt-2.5">
                          {m.actions.map((act) => (
                            <ActionProposalCard
                              key={act.id}
                              action={act}
                              onUpdated={(updated) => {
                                setMessages((prev) =>
                                  prev.map((msg) =>
                                    msg.id !== m.id
                                      ? msg
                                      : {
                                          ...msg,
                                          actions: (msg.actions ?? []).map((a) =>
                                            a.id === updated.id ? updated : a,
                                          ),
                                        },
                                  ),
                                );
                              }}
                            />
                          ))}
                        </div>
                      ) : null}
                    </BubbleContent>

                    <div className="mt-2.5 pt-1.5 border-t border-border/30 flex items-center justify-between text-muted-foreground w-full min-w-0">
                      <CopyMessageButton text={cleanContent || m.content} />
                      {m.createdAt ? (
                        <ChatBubbleTimestamp
                          timestamp={formatRelativeTime(m.createdAt)}
                          className="text-[10px]"
                        />
                      ) : null}
                    </div>
                  </Bubble>
                </div>
              </ChatBubble>
            );
          })
        )}
        {sending ? (
          <ChatBubble variant="received" className="max-w-[94%] sm:max-w-[88%] min-w-0">
            <div className="size-8 rounded-full border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0 mt-0.5 shadow-2xs">
              <BotIcon className="size-4 text-primary animate-pulse" />
            </div>
            <div className="flex flex-col gap-1 max-w-full min-w-0 items-start flex-1 overflow-hidden">
              <Bubble
                variant="received"
                align="start"
                className="p-3.5 text-xs sm:text-sm leading-relaxed max-w-full w-full bg-card text-card-foreground border border-border/80 shadow-xs overflow-hidden"
              >
                <span className="text-[11px] font-bold text-primary block truncate mb-2 pb-1 border-b border-border/40 w-full min-w-0">
                  {streamEvents.length > 0
                    ? formatStreamEventLabel(streamEvents[streamEvents.length - 1])
                    : "در حال تحلیل درخواست…"}
                </span>
                <LiveExecutionPipeline events={streamEvents} />
              </Bubble>
            </div>
          </ChatBubble>
        ) : null}
        <div ref={bottomRef} />
      </div>

      {/* Input form */}
      <form
        onSubmit={handleSend}
        className="p-2.5 sm:p-3 border-t border-border/60 bg-card shrink-0 space-y-2 z-10 w-full min-w-0 max-w-full pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))]"
      >
        <div className="relative flex items-end gap-2 p-1.5 rounded-2xl border border-border/80 bg-background/90 focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all shadow-xs w-full min-w-0">
          <textarea
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder="سوالی درباره لیدها، املاک یا قراردادها بپرسید… (Shift+Enter برای خط جدید)"
            disabled={sending}
            className="min-h-10 md:min-h-9 max-h-36 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent px-2.5 py-2 text-xs sm:text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground"
          />
          <Button
            type="submit"
            disabled={sending || !input.trim()}
            size="icon-sm"
            className="rounded-xl shrink-0 size-10 md:size-8"
          >
            {sending ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <SendIcon className="size-4" />
            )}
          </Button>
        </div>
      </form>
    </>
  );

  if (isPage) {
    return (
      <div className="relative flex min-h-0 flex-1 w-full h-full gap-0 lg:gap-3 overflow-hidden">
        {/* Desktop Sidebar (hidden on mobile, collapsible on desktop) */}
        <aside
          className={cn(
            "hidden lg:flex min-h-0 flex-col overflow-hidden rounded-xl border border-border/70 bg-card transition-all duration-200",
            sidebarCollapsed ? "w-0 p-0 border-0 opacity-0 pointer-events-none" : "w-72 shrink-0",
          )}
        >
          {conversationHistoryContent}
        </aside>

        {/* Chat Section (Full width & full height on mobile) */}
        <section className="flex min-h-0 flex-1 flex-col w-full h-full overflow-hidden rounded-none md:rounded-xl border-0 md:border md:border-border/70 bg-card shadow-none md:shadow-xs">
          {chatBody}
        </section>

        {/* Mobile History Hamburger Drawer */}
        <Sheet open={mobileHistoryOpen} onOpenChange={setMobileHistoryOpen}>
          <SheetContent
            side="right"
            className="w-[84vw] max-w-sm p-0 gap-0 flex flex-col border-s border-border bg-card"
          >
            <SheetHeader className="sr-only">
              <SheetTitle>تاریخچه گفتگوها</SheetTitle>
              <SheetDescription>فهرست تمام گفتگوهای پیشین با دستیار هوشمند</SheetDescription>
            </SheetHeader>
            {conversationHistoryContent}
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 min-w-0 w-full max-w-full flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 w-full min-w-0 items-center gap-2 overflow-x-auto border-b border-border/60 bg-muted/20 px-3 py-2 scrollbar-none">
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="md:h-7 shrink-0 gap-1 px-2.5 text-xs rounded-lg border-dashed"
          onClick={handleNewThread}
        >
          <PlusIcon className="size-3.5" />
          <span>گفتگوی جدید</span>
        </Button>
        {drawerThreadList}
      </div>
      {chatBody}
    </div>
  );
}
