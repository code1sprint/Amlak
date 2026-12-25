"use client";

/**
 * Real-time WebSocket hook for Colleague Chat
 */

import * as React from "react";
import { getChatWsUrl } from "@/lib/chat-ws";
import { useChatStore } from "@/store/chat-store";
import { useUserStore } from "@/store/user-store";
import {
  playMessageSound,
  showBrowserChatNotification,
} from "@/lib/chat-notifications";
import { toast } from "sonner";
import type { ChatMessage } from "@/types";

interface ChatWSEvent {
  type:
    | "new_message"
    | "message_edited"
    | "message_deleted"
    | "message_reaction"
    | "user_typing"
    | "messages_read"
    | "user_presence"
    | "conversation_updated"
    | "conversation_deleted";
  conversationId?: string;
  targetUserIds?: string[];
  payload: any;
}

export function useChatSocket() {
  const currentUser = useUserStore((s) => s.currentUser);
  const onNewMessage = useChatStore((s) => s.onNewMessage);
  const onMessageEdited = useChatStore((s) => s.onMessageEdited);
  const onMessageDeleted = useChatStore((s) => s.onMessageDeleted);
  const onMessageReaction = useChatStore((s) => s.onMessageReaction);
  const onMessagesRead = useChatStore((s) => s.onMessagesRead);
  const onUserPresence = useChatStore((s) => s.onUserPresence);
  const onUserTyping = useChatStore((s) => s.onUserTyping);
  const onConversationUpdated = useChatStore((s) => s.onConversationUpdated);
  const onConversationDeleted = useChatStore((s) => s.onConversationDeleted);
  const fetchConversations = useChatStore((s) => s.fetchConversations);
  const fetchColleagues = useChatStore((s) => s.fetchColleagues);
  const fetchTotalUnread = useChatStore((s) => s.fetchTotalUnread);
  const setSendTyping = useChatStore((s) => s.setSendTyping);

  const wsRef = React.useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = React.useRef<NodeJS.Timeout | null>(null);
  const backoffRef = React.useRef(1000);

  const sendTyping = React.useCallback((conversationId: string) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(
        JSON.stringify({
          action: "typing",
          conversationId,
        }),
      );
    }
  }, []);

  React.useEffect(() => {
    setSendTyping(sendTyping);
  }, [sendTyping, setSendTyping]);

  React.useEffect(() => {
    if (!currentUser) return;

    // Initial fetch of chat list & colleagues
    void fetchConversations();
    void fetchColleagues();
    void fetchTotalUnread();

    let isMounted = true;

    function connect() {
      const url = getChatWsUrl();
      if (!url) return;

      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        backoffRef.current = 1000;
      };

      ws.onmessage = (event) => {
        try {
          const data: ChatWSEvent = JSON.parse(event.data);
          switch (data.type) {
            case "new_message": {
              const msg = data.payload as ChatMessage;
              onNewMessage(msg);

              const state = useChatStore.getState();
              const isFromOtherUser = !currentUser || msg.senderId !== currentUser.id;

              if (isFromOtherUser) {
                // Play notification audio chime
                playMessageSound();

                // Compute display sender and preview
                const conv = state.conversations.find((c) => c.id === msg.conversationId);
                const sender = state.colleagues.find((u) => u.id === msg.senderId);
                let senderName = "همکار";
                if (sender) {
                  senderName = sender.fullName || "همکار";
                } else if (conv && conv.type === "DIRECT") {
                  senderName = conv.title || "همکار";
                }

                let title = senderName;
                if (conv && conv.type === "CHANNEL") {
                  title = `${conv.title}: ${senderName}`;
                }

                let preview = msg.content || "";
                if (msg.type === "VOICE") {
                  preview = "پیام صوتی جدید 🎙️";
                } else if (msg.type === "IMAGE") {
                  preview = "تصویر جدید 🖼️";
                } else if (msg.type === "PROPERTY_CARD") {
                  preview = "کارت ملک ارسال شد 🏢";
                } else if (msg.type === "FILE") {
                  preview = "فایل پیوست جدید 📎";
                }

                const isHidden = typeof document !== "undefined" && document.hidden;
                const isDifferentConv = state.activeConversationId !== msg.conversationId;

                // Show desktop browser notification if window is hidden or user is viewing another chat
                if (isHidden || isDifferentConv) {
                  showBrowserChatNotification({
                    title,
                    body: preview,
                    conversationId: msg.conversationId,
                  });
                }

                // If user is currently browsing other CRM pages (outside /chat), show an in-app toast
                if (typeof window !== "undefined" && !window.location.pathname.startsWith("/chat")) {
                  toast.info(title, {
                    description: preview,
                    action: {
                      label: "مشاهده پیام",
                      onClick: () => {
                        state.setActiveConversationId(msg.conversationId);
                        window.location.href = "/chat";
                      },
                      actionButtonStyle: {
                        backgroundColor: "var(--primary)",
                        color: "var(--primary-foreground)",
                        fontWeight: "600",
                        borderRadius: "0.5rem",
                      },
                    },
                  });
                }
              }
              break;
            }
            case "message_edited":
              if (data.payload) {
                onMessageEdited(data.payload as ChatMessage);
              }
              break;
            case "message_deleted":
              if (data.payload?.conversationId && data.payload?.messageId) {
                onMessageDeleted(
                  data.payload.conversationId,
                  data.payload.messageId,
                );
              }
              break;
            case "message_reaction":
              if (
                data.payload?.conversationId &&
                data.payload?.messageId &&
                data.payload?.reactions
              ) {
                onMessageReaction(
                  data.payload.conversationId,
                  data.payload.messageId,
                  data.payload.reactions,
                );
              }
              break;
            case "messages_read":
              if (data.payload?.conversationId && data.payload?.readBy) {
                onMessagesRead(
                  data.payload.conversationId,
                  data.payload.readBy,
                );
              }
              break;
            case "user_presence":
              if (data.payload?.userId !== undefined) {
                onUserPresence(
                  data.payload.userId,
                  Boolean(data.payload.isOnline),
                );
              }
              break;
            case "user_typing":
              if (data.payload?.conversationId && data.payload?.userId) {
                onUserTyping(data.payload.conversationId, data.payload.userId);
              }
              break;
            case "conversation_updated":
              if (data.payload?.id) {
                onConversationUpdated(data.payload);
              }
              break;
            case "conversation_deleted":
              if (data.payload?.conversationId) {
                onConversationDeleted(data.payload.conversationId);
              }
              break;
          }
        } catch {
          // ignore invalid json
        }
      };

      ws.onclose = () => {
        wsRef.current = null;
        if (!isMounted) return;
        const nextDelay = Math.min(backoffRef.current * 1.5, 30_000);
        backoffRef.current = nextDelay;
        reconnectTimeoutRef.current = setTimeout(connect, nextDelay);
      };

      ws.onerror = () => {
        ws.close();
      };
    }

    connect();

    return () => {
      isMounted = false;
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [
    currentUser,
    fetchColleagues,
    fetchConversations,
    fetchTotalUnread,
    onMessageDeleted,
    onMessageEdited,
    onMessageReaction,
    onMessagesRead,
    onNewMessage,
    onUserPresence,
    onUserTyping,
    onConversationUpdated,
    onConversationDeleted,
  ]);

  return { sendTyping };
}
