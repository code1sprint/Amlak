"use client";

/**
 * AMLAK CRM — Staff assistant chat body (drawer + dedicated page).
 */

import * as React from "react";
import Link from "next/link";
import {
  BotIcon,
  CheckIcon,
  CopyIcon,
  Loader2Icon,
  MessageSquareIcon,
  PlusIcon,
  SendIcon,
} from "lucide-react";
import { toast } from "sonner";

import { MarkdownMessage } from "@/components/assistant/markdown-message";
import { EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import * as assistant from "@/services/assistant-service";
import type { AssistantMessage, AssistantThread } from "@/services/assistant-service";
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

export function AssistantPanel({
  variant = "drawer",
}: {
  variant?: AssistantPanelVariant;
}) {
  const [threads, setThreads] = React.useState<AssistantThread[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<AssistantMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [loadingList, setLoadingList] = React.useState(true);
  const [loadingMsgs, setLoadingMsgs] = React.useState(false);
  const [sending, setSending] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement>(null);
  const isPage = variant === "page";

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
    if (!activeId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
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
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "ساخت گفتگو ناموفق بود");
    }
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
      const res = await assistant.sendMessage(threadId, text);
      setMessages((prev) => {
        const withoutTmp = prev.filter((m) => m.id !== optimistic.id);
        return [...withoutTmp, res.userMessage, res.assistantMessage];
      });
      void refreshThreads();
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      toast.error(err instanceof Error ? err.message : "ارسال پیام ناموفق بود");
    } finally {
      setSending(false);
    }
  }

  const threadList = (
    <>
      {loadingList ? (
        <p className="px-2 py-4 text-center text-xs text-muted-foreground">در حال بارگذاری…</p>
      ) : threads.length === 0 ? (
        <p className="px-2 py-4 text-center text-xs text-muted-foreground">هنوز گفتگویی نیست</p>
      ) : isPage ? (
        <ul className="space-y-1">
          {threads.map((th) => (
            <li key={th.id}>
              <button
                type="button"
                onClick={() => setActiveId(th.id)}
                className={cn(
                  "w-full rounded-lg px-2.5 py-2 text-right text-sm transition-colors",
                  activeId === th.id
                    ? "bg-accent text-accent-foreground"
                    : "hover:bg-muted/70",
                )}
              >
                <span className="line-clamp-2 font-medium">{th.title || "بدون عنوان"}</span>
                <span className="mt-0.5 block text-[11px] text-muted-foreground">
                  {formatRelativeTime(th.updatedAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        threads.map((th) => (
          <button
            key={th.id}
            type="button"
            onClick={() => setActiveId(th.id)}
            className={cn(
              "max-w-[9rem] shrink-0 truncate rounded-lg px-2.5 py-1.5 text-xs transition-colors",
              activeId === th.id
                ? "bg-accent text-accent-foreground"
                : "bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground",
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
      <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <MessageSquareIcon className="size-4 text-primary" />
          <span className="text-sm font-medium">گفتگو با دستیار</span>
        </div>
        <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
          به زودی
        </span>
      </div>

      <div className="mx-4 mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-200">
        <div className="flex items-center gap-2 font-medium">
          <BotIcon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>دستیار هوشمند در حال توسعه است (به زودی)</span>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-amber-800/80 dark:text-amber-300/80">
          سرویس هوش مصنوعی هنوز به صورت کامل توسعه نیافته است و این قابلیت به زودی در دسترس قرار می‌گیرد.
        </p>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {loadingMsgs ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={BotIcon}
            title="دستیار هوشمند — به زودی"
            description="سرویس هوش مصنوعی هنوز در حال توسعه است و پس از تکمیل، پاسخگوی پرسش‌های شما درباره لیدها، املاک و معاملات خواهد بود."
          />
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                "flex",
                m.role === "user" ? "justify-start" : "justify-end",
              )}
            >
              <div
                className={cn(
                  "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed",
                  m.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "max-w-[95%] bg-muted text-foreground sm:max-w-[90%]",
                )}
              >
                {m.role === "user" ? (
                  <p className="whitespace-pre-wrap">{m.content}</p>
                ) : (
                  <MarkdownMessage content={m.content} />
                )}
                {m.citations && m.citations.length > 0 ? (
                  <ul className="mt-2 space-y-1 border-t border-border/40 pt-2">
                    {m.citations.map((c) => (
                      <li key={`${c.entityType}-${c.entityId}`}>
                        <Link
                          href={c.href}
                          className="text-xs underline-offset-2 hover:underline"
                        >
                          {c.label || c.entityId}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {m.role !== "user" ? (
                  <div className="mt-1.5 flex justify-end">
                    <CopyMessageButton text={m.content} />
                  </div>
                ) : null}
              </div>
            </div>
          ))
        )}
        {sending ? (
          <div className="flex justify-end">
            <div className="flex items-center gap-2 rounded-2xl bg-muted px-3 py-2 text-xs text-muted-foreground">
              <Loader2Icon className="size-3.5 animate-spin" />
              در حال فکر کردن…
            </div>
          </div>
        ) : null}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          toast.info("این بخش هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)");
        }}
        className="flex shrink-0 gap-2 border-t border-border/60 p-3"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="این بخش هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)…"
          disabled={true}
          className="h-10 flex-1 rounded-lg border border-border bg-muted/40 px-3 text-sm cursor-not-allowed text-muted-foreground outline-none ring-offset-background"
        />
        <Button type="submit" disabled={true} size="icon">
          <SendIcon className="size-4" />
        </Button>
      </form>
    </>
  );

  if (isPage) {
    return (
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-[240px_1fr]">
        <aside className="flex min-h-0 flex-col rounded-xl border border-border/70 bg-card">
          <div className="flex items-center justify-between border-b border-border/60 px-3 py-2">
            <span className="text-xs font-medium text-muted-foreground">گفتگوها</span>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={true}
              className="opacity-50 cursor-not-allowed text-xs"
              onClick={() => toast.info("این بخش هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)")}
            >
              جدید
            </Button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">{threadList}</div>
        </aside>
        <section className="flex min-h-0 flex-col rounded-xl border border-border/70 bg-card">
          {chatBody}
        </section>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 overflow-x-auto border-b border-border/60 px-3 py-2">
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={true}
          className="shrink-0 opacity-50 cursor-not-allowed text-xs"
          onClick={() => toast.info("این بخش هنوز به صورت کامل توسعه پیدا نکرده است (به زودی)")}
        >
          <PlusIcon className="size-3.5" />
          جدید
        </Button>
        {threadList}
      </div>
      {chatBody}
    </div>
  );
}
