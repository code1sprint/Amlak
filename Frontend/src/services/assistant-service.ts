/**
 * AMLAK CRM — staff assistant (tool-calling chatbot).
 */

import { apiRequest, resolveApiBase } from "@/services/http-client";
import { getAccessToken } from "@/services/auth-token";

export interface AssistantCitation {
  entityType: string;
  entityId: string;
  label: string;
  href: string;
}

export interface AssistantToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface AssistantActionField {
  label: string;
  value: string;
}

export interface AssistantActionProposal {
  id: string;
  threadId: string;
  messageId: string;
  toolName: string;
  operation: "create" | "update" | "delete" | "transition" | string;
  entityType: string;
  entityId?: string;
  title: string;
  summary: string;
  fields?: AssistantActionField[];
  status: "PENDING" | "EXECUTED" | "CANCELLED" | "FAILED" | string;
  error?: string;
  citation?: AssistantCitation;
  createdAt: string;
  updatedAt: string;
}

export interface AssistantThread {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssistantMessage {
  id: string;
  threadId: string;
  role: "user" | "assistant" | string;
  content: string;
  citations?: AssistantCitation[];
  toolCalls?: AssistantToolCall[];
  actions?: AssistantActionProposal[];
  model?: string;
  createdAt: string;
}

export interface SendMessageResult {
  userMessage: AssistantMessage;
  assistantMessage: AssistantMessage;
}

export async function createThread(title?: string): Promise<AssistantThread> {
  return apiRequest<AssistantThread>("/api/v1/assistant/threads", {
    method: "POST",
    body: { title: title ?? "" },
  });
}

export async function listThreads(): Promise<AssistantThread[]> {
  const res = await apiRequest<{ data: AssistantThread[] }>("/api/v1/assistant/threads");
  return res.data ?? [];
}

export async function listMessages(threadId: string): Promise<AssistantMessage[]> {
  const res = await apiRequest<{ data: AssistantMessage[] }>(
    `/api/v1/assistant/threads/${encodeURIComponent(threadId)}/messages`,
  );
  return res.data ?? [];
}

export async function sendMessage(
  threadId: string,
  content: string,
): Promise<SendMessageResult> {
  return apiRequest<SendMessageResult>(
    `/api/v1/assistant/threads/${encodeURIComponent(threadId)}/messages`,
    {
      method: "POST",
      body: { content },
    },
  );
}

export interface AssistantStreamEvent {
  type: "status" | "tool" | "done" | "error";
  message?: string;
  tool?: string;
  result?: SendMessageResult;
  error?: string;
}

export async function sendMessageStream(
  threadId: string,
  content: string,
  onEvent?: (ev: AssistantStreamEvent) => void,
): Promise<SendMessageResult> {
  const token = getAccessToken();
  const res = await fetch(
    `${resolveApiBase()}/api/v1/assistant/threads/${encodeURIComponent(threadId)}/messages/stream`,
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ content }),
    },
  );

  if (!res.ok || !res.body) {
    return sendMessage(threadId, content);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalResult: SendMessageResult | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() ?? "";
    for (const chunk of chunks) {
      const line = chunk
        .split("\n")
        .find((l) => l.startsWith("data: "));
      if (!line) continue;
      try {
        const ev = JSON.parse(line.slice(6)) as AssistantStreamEvent;
        onEvent?.(ev);
        if (ev.type === "error") {
          throw new Error(ev.error || "خطا در پردازش درخواست");
        }
        if (ev.type === "done" && ev.result) {
          finalResult = ev.result;
        }
      } catch (e) {
        if (e instanceof Error && e.message && !e.message.includes("JSON")) {
          throw e;
        }
      }
    }
  }

  if (!finalResult) {
    throw new Error("پاسخی از سرور دریافت نشد");
  }
  return finalResult;
}

export async function confirmAction(actionId: string): Promise<AssistantActionProposal> {
  return apiRequest<AssistantActionProposal>(
    `/api/v1/assistant/actions/${encodeURIComponent(actionId)}/confirm`,
    { method: "POST" },
  );
}

export async function cancelAction(actionId: string): Promise<AssistantActionProposal> {
  return apiRequest<AssistantActionProposal>(
    `/api/v1/assistant/actions/${encodeURIComponent(actionId)}/cancel`,
    { method: "POST" },
  );
}
