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
  Loader2Icon,
  MessageSquareIcon,
  PlusIcon,
  SendIcon,
} from "lucide-react";
import { toast } from "sonner";

import { MarkdownMessage } from "@/components/assistant/markdown-message";
import { LiveExecutionPipeline } from "@/components/assistant/live-execution-pipeline";
import {
  getEffectiveToolCalls,
  ToolCallsTrace,
} from "@/components/assistant/tool-call-trace";
import { VoiceRecorder } from "@/components/assistant/voice-recorder";
import { VoiceSpeaker } from "@/components/assistant/voice-speaker";
import { EmptyState } from "@/components/shared";
import { Button } from "@/components/ui/button";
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

function parseMessageContent(raw: string): { reasoning?: string; content: string } {
  const match = raw.match(/<think>([\s\S]*?)<\/think>/i);
  if (match) {
    const reasoning = match[1].trim();
    const content = raw.replace(/<think>[\s\S]*?<\/think>/i, "").trim();
    return { reasoning, content };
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
    <div className="mb-2">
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
          <TraceCollapsibleContent className="mt-1.5 whitespace-pre-wrap rounded-lg border border-border/40 bg-background/60 p-2.5 text-xs leading-relaxed text-muted-foreground">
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
  const [threads, setThreads] = React.useState<AssistantThread[]>([]);
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const [messages, setMessages] = React.useState<AssistantMessage[]>([]);
  const [input, setInput] = React.useState("");
  const [pendingPrompt, setPendingPrompt] = React.useState("");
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
    setPendingPrompt(text);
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
      setPendingPrompt("");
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
        <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
          آنلاین
        </span>
      </div>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {loadingMsgs ? (
          <div className="flex justify-center py-12 text-muted-foreground">
            <Loader2Icon className="size-5 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <EmptyState
            icon={BotIcon}
            title="دستیار هوشمند پالیز"
            description="می‌توانید درباره لیدها، املاک، قراردادها، گزارش‌ها و عملکرد مشاوران از من سؤال بپرسید."
          />
        ) : (
          messages.map((m) => {
            const { reasoning, content: cleanContent } =
              m.role !== "user"
                ? parseMessageContent(m.content)
                : { content: m.content, reasoning: undefined };

            return (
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
                    <>
                      {(() => {
                        const effectiveCalls = getEffectiveToolCalls(m.toolCalls, m.citations);
                        return effectiveCalls.length > 0 ? (
                          <ToolCallsTrace calls={effectiveCalls} />
                        ) : null;
                      })()}
                      {reasoning ? <ReasoningRow text={reasoning} /> : null}
                      <MarkdownMessage content={cleanContent} />
                    </>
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
                    <div className="mt-1.5 flex items-center justify-end gap-1">
                      <VoiceSpeaker text={cleanContent} />
                      <CopyMessageButton text={cleanContent} />
                    </div>
                  ) : null}
                </div>
              </div>
            );
          })
        )}
        {sending ? (
          <LiveExecutionPipeline prompt={pendingPrompt} />
        ) : null}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={handleSend}
        className="flex shrink-0 items-center gap-2 border-t border-border/60 p-3"
      >
        <VoiceRecorder
          disabled={sending}
          onTranscribed={(text) => {
            setInput((prev) => (prev ? `${prev} ${text}` : text));
          }}
        />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="سوالی درباره لیدها، املاک یا قراردادها بپرسید…"
          disabled={sending}
          className="h-10 flex-1 rounded-lg border border-border bg-background px-3 text-sm text-foreground outline-none ring-offset-background placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
        />
        <Button type="submit" disabled={sending || !input.trim()} size="icon">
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
              className="text-xs"
              onClick={handleNewThread}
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
          className="shrink-0 text-xs"
          onClick={handleNewThread}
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
