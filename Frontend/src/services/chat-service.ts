/**
 * AMLAK CRM — Colleague Chat Service
 */

import type {
  ChatColleague,
  ChatConversation,
  ChatMessage,
  ChatMessageListResponse,
  ChatMessageMetadata,
  ChatMessageType,
  ChatUploadResponse,
} from "@/types";
import { apiRequest, apiUpload } from "@/services/http-client";

export async function getConversations(): Promise<ChatConversation[]> {
  try {
    const res = await apiRequest<ChatConversation[]>("/api/v1/chat/conversations");
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function getConversation(id: string): Promise<ChatConversation> {
  return apiRequest<ChatConversation>(`/api/v1/chat/conversations/${id}`);
}

export async function createChannel(data: {
  title: string;
  topic?: string;
  icon?: string;
  allowedRoles: string[];
  isReadOnly: boolean;
}): Promise<ChatConversation> {
  return apiRequest<ChatConversation>("/api/v1/chat/channels", {
    method: "POST",
    body: data,
  });
}

export async function updateChannel(
  id: string,
  data: {
    title: string;
    topic?: string;
    icon?: string;
    allowedRoles: string[];
    isReadOnly: boolean;
  },
): Promise<ChatConversation> {
  return apiRequest<ChatConversation>(`/api/v1/chat/channels/${id}`, {
    method: "PUT",
    body: data,
  });
}

export async function deleteChannel(id: string): Promise<void> {
  await apiRequest<void>(`/api/v1/chat/channels/${id}`, {
    method: "DELETE",
  });
}

export async function startDirectChat(targetUserId: string): Promise<ChatConversation> {
  return apiRequest<ChatConversation>("/api/v1/chat/direct", {
    method: "POST",
    body: { targetUserId },
  });
}

export async function getMessages(
  conversationId: string,
  before?: string,
  limit = 40,
): Promise<ChatMessageListResponse> {
  try {
    const res = await apiRequest<ChatMessageListResponse>(
      `/api/v1/chat/conversations/${conversationId}/messages`,
      {
        query: {
          before,
          limit,
        },
      },
    );
    return {
      messages: Array.isArray(res?.messages) ? res.messages : [],
      nextCursor: res?.nextCursor,
      hasMore: Boolean(res?.hasMore),
    };
  } catch {
    return {
      messages: [],
      hasMore: false,
    };
  }
}

export async function sendMessage(
  conversationId: string,
  data: {
    type: ChatMessageType;
    content: string;
    metadata?: ChatMessageMetadata;
    replyToMessageId?: string;
  },
): Promise<ChatMessage> {
  return apiRequest<ChatMessage>(
    `/api/v1/chat/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: data,
    },
  );
}

export async function toggleMessageReaction(
  messageId: string,
  emoji: string,
): Promise<any> {
  return apiRequest<any>(`/api/v1/chat/messages/${messageId}/reactions`, {
    method: "POST",
    body: { emoji },
  });
}

export async function markConversationAsRead(conversationId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/chat/conversations/${conversationId}/read`, {
    method: "POST",
  });
}

export async function getTotalUnreadCount(): Promise<number> {
  const res = await apiRequest<{ unreadCount: number }>("/api/v1/chat/unread");
  return res.unreadCount ?? 0;
}

export async function getColleagues(): Promise<ChatColleague[]> {
  try {
    const res = await apiRequest<ChatColleague[]>("/api/v1/chat/colleagues");
    return Array.isArray(res) ? res : [];
  } catch {
    return [];
  }
}

export async function editMessage(
  messageId: string,
  content: string,
): Promise<ChatMessage> {
  return apiRequest<ChatMessage>(`/api/v1/chat/messages/${messageId}`, {
    method: "PUT",
    body: { content },
  });
}

export async function deleteMessage(messageId: string): Promise<void> {
  await apiRequest<void>(`/api/v1/chat/messages/${messageId}`, {
    method: "DELETE",
  });
}

export async function uploadChatAttachment(
  file: Blob | File,
  filename: string,
  conversationId: string,
  duration?: number,
): Promise<ChatUploadResponse> {
  const formData = new FormData();
  formData.append("file", file, filename);
  formData.append("conversationId", conversationId);
  if (duration !== undefined) {
    formData.append("duration", String(duration));
  }

  return apiUpload<ChatUploadResponse>("/api/v1/chat/upload", formData);
}
