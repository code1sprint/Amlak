/**
 * AMLAK CRM — staff assistant (tool-calling chatbot).
 */

import { apiRequest } from "@/services/http-client";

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

export interface TranscribeAudioResult {
  text: string;
}

export interface SynthesizeSpeechResult {
  audioBase64: string;
  format: string;
}

export async function transcribeAudio(
  audioBase64: string,
  format = "webm",
  prompt?: string,
): Promise<TranscribeAudioResult> {
  return apiRequest<TranscribeAudioResult>("/api/v1/assistant/transcribe", {
    method: "POST",
    body: {
      audioBase64,
      format,
      prompt,
    },
  });
}

export async function synthesizeSpeech(
  text: string,
  voice?: string,
): Promise<SynthesizeSpeechResult> {
  return apiRequest<SynthesizeSpeechResult>("/api/v1/assistant/speech", {
    method: "POST",
    body: {
      text,
      voice,
    },
  });
}
