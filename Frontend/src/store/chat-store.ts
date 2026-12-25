/**
 * AMLAK CRM — Colleague Chat Store (Zustand)
 */

import { create } from "zustand";
import type {
  ChatColleague,
  ChatConversation,
  ChatMessage,
} from "@/types";
import {
  type ChatThemeId,
  DEFAULT_CHAT_THEME_ID,
  DEFAULT_DOODLE_OPACITY,
} from "@/constants/chat-themes";
import {
  getColleagues,
  getConversations,
  getMessages,
  getTotalUnreadCount,
  markConversationAsRead,
} from "@/services/chat-service";

const getInitialTheme = (): ChatThemeId => {
  if (typeof window === "undefined") return DEFAULT_CHAT_THEME_ID;
  try {
    const saved = localStorage.getItem("amlak_chat_theme_id");
    if (
      saved &&
      ["burgundy", "emerald", "navy", "charcoal", "terracotta", "amethyst"].includes(
        saved,
      )
    ) {
      return saved as ChatThemeId;
    }
  } catch {}
  return DEFAULT_CHAT_THEME_ID;
};

const getInitialDoodleOpacity = (): number => {
  if (typeof window === "undefined") return DEFAULT_DOODLE_OPACITY;
  try {
    const saved = localStorage.getItem("amlak_chat_doodle_opacity");
    if (saved !== null) {
      const val = Number(saved);
      if (!Number.isNaN(val) && val >= 0 && val <= 100) return val;
    }
  } catch {}
  return DEFAULT_DOODLE_OPACITY;
};

interface ChatState {
  conversations: ChatConversation[];
  activeConversationId: string | null;
  messages: Record<string, ChatMessage[]>;
  hasMoreMessages: Record<string, boolean>;
  nextCursor: Record<string, string | undefined>;
  colleagues: ChatColleague[];
  totalUnread: number;
  isFloatingOpen: boolean;
  isChatDrawerOpen: boolean;
  chatDrawerWidth: number;
  isChannelDialogOpen: boolean;
  editingChannel: ChatConversation | null;
  replyingToMessage: ChatMessage | null;
  typingUsers: Record<string, { userId: string; timestamp: number }>;
  loadingConversations: boolean;
  loadingMessages: boolean;

  chatThemeId: ChatThemeId;
  doodleOpacity: number;
  setChatThemeId: (id: ChatThemeId) => void;
  setDoodleOpacity: (opacity: number) => void;

  setFloatingOpen: (open: boolean) => void;
  toggleFloatingOpen: () => void;
  setChatDrawerOpen: (open: boolean) => void;
  toggleChatDrawerOpen: () => void;
  setChatDrawerWidth: (width: number) => void;
  setActiveConversationId: (id: string | null) => void;
  setReplyingToMessage: (msg: ChatMessage | null) => void;
  setChannelDialogOpen: (open: boolean, channel?: ChatConversation | null) => void;

  fetchConversations: () => Promise<void>;
  fetchMessages: (conversationId: string, more?: boolean) => Promise<void>;
  fetchColleagues: () => Promise<void>;
  fetchTotalUnread: () => Promise<void>;
  sendTyping: (conversationId: string) => void;
  setSendTyping: (fn: (id: string) => void) => void;

  onNewMessage: (message: ChatMessage) => void;
  onMessageEdited: (message: ChatMessage) => void;
  onMessageDeleted: (conversationId: string, messageId: string) => void;
  onMessageReaction: (conversationId: string, messageId: string, reactions: any[]) => void;
  onMessagesRead: (conversationId: string, readBy: string) => void;
  onUserPresence: (userId: string, isOnline: boolean) => void;
  onUserTyping: (conversationId: string, userId: string) => void;
  onConversationUpdated: (conversation: ChatConversation) => void;
  onConversationDeleted: (conversationId: string) => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversationId: null,
  messages: {},
  hasMoreMessages: {},
  nextCursor: {},
  colleagues: [],
  totalUnread: 0,
  isFloatingOpen: false,
  isChatDrawerOpen: false,
  chatDrawerWidth: 500,
  isChannelDialogOpen: false,
  editingChannel: null,
  replyingToMessage: null,
  chatThemeId: getInitialTheme(),
  doodleOpacity: getInitialDoodleOpacity(),
  typingUsers: {},
  loadingConversations: false,
  loadingMessages: false,

  setChatThemeId: (id) => {
    set({ chatThemeId: id });
    try {
      localStorage.setItem("amlak_chat_theme_id", id);
    } catch {}
  },
  setDoodleOpacity: (opacity) => {
    const clamped = Math.max(0, Math.min(100, opacity));
    set({ doodleOpacity: clamped });
    try {
      localStorage.setItem("amlak_chat_doodle_opacity", String(clamped));
    } catch {}
  },

  setFloatingOpen: (open) => set({ isFloatingOpen: open }),
  toggleFloatingOpen: () => set((s) => ({ isFloatingOpen: !s.isFloatingOpen })),
  setChatDrawerOpen: (open) => set({ isChatDrawerOpen: open }),
  toggleChatDrawerOpen: () => set((s) => ({ isChatDrawerOpen: !s.isChatDrawerOpen })),
  setChatDrawerWidth: (width) => set({ chatDrawerWidth: Math.max(360, Math.min(750, width)) }),

  setActiveConversationId: (id) => {
    set({ activeConversationId: id, replyingToMessage: null });
    if (id) {
      void get().fetchMessages(id);
      void markConversationAsRead(id);
      // Update local unread counter
      set((s) => {
        const convs = s.conversations.map((c) =>
          c.id === id ? { ...c, unreadCount: 0 } : c,
        );
        const unreadSum = convs.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
        return { conversations: convs, totalUnread: unreadSum };
      });
    }
  },

  setChannelDialogOpen: (open, channel = null) =>
    set({ isChannelDialogOpen: open, editingChannel: channel }),

  setReplyingToMessage: (msg) => set({ replyingToMessage: msg }),

  fetchConversations: async () => {
    set({ loadingConversations: true });
    try {
      const raw = await getConversations();
      const convs = Array.isArray(raw) ? raw : [];
      const unreadSum = convs.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
      set({
        conversations: convs,
        totalUnread: unreadSum,
        loadingConversations: false,
      });
    } catch {
      set({ loadingConversations: false });
    }
  },

  fetchMessages: async (conversationId: string, more = false) => {
    const s = get();
    if (s.loadingMessages) return;

    set({ loadingMessages: true });
    try {
      const cursor = more ? s.nextCursor[conversationId] : undefined;
      const res = await getMessages(conversationId, cursor);
      const incoming = Array.isArray(res?.messages) ? res.messages : [];

      set((state) => {
        const existing = more ? state.messages[conversationId] || [] : [];
        const merged = more ? [...incoming, ...existing] : incoming;
        return {
          messages: {
            ...state.messages,
            [conversationId]: merged,
          },
          hasMoreMessages: {
            ...state.hasMoreMessages,
            [conversationId]: Boolean(res?.hasMore),
          },
          nextCursor: {
            ...state.nextCursor,
            [conversationId]: res?.nextCursor,
          },
          loadingMessages: false,
        };
      });
    } catch {
      set({ loadingMessages: false });
    }
  },

  fetchColleagues: async () => {
    try {
      const raw = await getColleagues();
      const list = Array.isArray(raw) ? raw : [];
      set({ colleagues: list });
    } catch {
      // ignore
    }
  },

  fetchTotalUnread: async () => {
    try {
      const count = await getTotalUnreadCount();
      set({ totalUnread: count || 0 });
    } catch {
      // ignore
    }
  },

  sendTyping: () => {},
  setSendTyping: (fn) => set({ sendTyping: fn }),

  onNewMessage: (message: ChatMessage) => {
    set((state) => {
      const convId = message.conversationId;
      const currentList = state.messages[convId] || [];
      const isAlreadyInList = currentList.some((m) => m.id === message.id);
      const nextMessages = isAlreadyInList
        ? currentList
        : [...currentList, message];

      const isActive = state.activeConversationId === convId;

      // Update conversations list last message
      const updatedConvs = state.conversations.map((c) => {
        if (c.id === convId) {
          return {
            ...c,
            lastMessage: {
              id: message.id,
              senderId: message.senderId,
              type: message.type,
              content: message.content,
              createdAt: message.createdAt,
            },
            unreadCount: isActive ? 0 : (c.unreadCount || 0) + 1,
            updatedAt: message.createdAt,
          };
        }
        return c;
      });

      // Sort conversations so most recently active is first
      updatedConvs.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      );

      const unreadSum = updatedConvs.reduce(
        (acc, c) => acc + (c.unreadCount || 0),
        0,
      );

      if (isActive) {
        void markConversationAsRead(convId);
      }

      return {
        messages: {
          ...state.messages,
          [convId]: nextMessages,
        },
        conversations: updatedConvs,
        totalUnread: unreadSum,
      };
    });
  },

  onMessageEdited: (message: ChatMessage) => {
    set((state) => {
      const convId = message.conversationId;
      const list = state.messages[convId] || [];
      const updated = list.map((m) =>
        m.id === message.id
          ? {
              ...m,
              content: message.content,
              isEdited: true,
              updatedAt: message.updatedAt,
            }
          : m,
      );

      const updatedConvs = state.conversations.map((c) => {
        if (c.id === convId && c.lastMessage?.id === message.id) {
          return {
            ...c,
            lastMessage: {
              ...c.lastMessage,
              content: message.content,
            },
          };
        }
        return c;
      });

      return {
        messages: {
          ...state.messages,
          [convId]: updated,
        },
        conversations: updatedConvs,
      };
    });
  },

  onMessageDeleted: (conversationId: string, messageId: string) => {
    set((state) => {
      const list = state.messages[conversationId] || [];
      const updated = list.map((m) =>
        m.id === messageId
          ? { ...m, isDeleted: true, content: "این پیام حذف شده است" }
          : m,
      );

      const updatedConvs = state.conversations.map((c) => {
        if (c.id === conversationId && c.lastMessage?.id === messageId) {
          return {
            ...c,
            lastMessage: {
              ...c.lastMessage,
              content: "این پیام حذف شده است",
            },
          };
        }
        return c;
      });

      return {
        messages: {
          ...state.messages,
          [conversationId]: updated,
        },
        conversations: updatedConvs,
      };
    });
  },

  onMessageReaction: (conversationId: string, messageId: string, reactions: any[]) => {
    set((state) => {
      const list = state.messages[conversationId] || [];
      const updated = list.map((m) =>
        m.id === messageId ? { ...m, reactions } : m,
      );
      return {
        messages: {
          ...state.messages,
          [conversationId]: updated,
        },
      };
    });
  },

  onMessagesRead: (conversationId: string, readBy: string) => {
    set((state) => {
      const list = state.messages[conversationId];
      if (!list) return state;

      const updated = list.map((m) => {
        const readSet = m.readBy || [];
        const deliveredSet = m.deliveredBy || [];
        const nextRead = readSet.includes(readBy) ? readSet : [...readSet, readBy];
        const nextDelivered = deliveredSet.includes(readBy)
          ? deliveredSet
          : [...deliveredSet, readBy];

        if (nextRead !== readSet || nextDelivered !== deliveredSet) {
          return { ...m, readBy: nextRead, deliveredBy: nextDelivered };
        }
        return m;
      });

      return {
        messages: {
          ...state.messages,
          [conversationId]: updated,
        },
      };
    });
  },

  onUserPresence: (userId: string, isOnline: boolean) => {
    set((state) => {
      const updatedColleagues = state.colleagues.map((u) =>
        u.id === userId ? { ...u, isOnline } : u,
      );
      const updatedConversations = state.conversations.map((c) => {
        if (c.targetUser && c.targetUser.id === userId) {
          return {
            ...c,
            targetUser: { ...c.targetUser, isOnline },
          };
        }
        return c;
      });
      return {
        colleagues: updatedColleagues,
        conversations: updatedConversations,
      };
    });
  },

  onUserTyping: (conversationId: string, userId: string) => {
    set((state) => ({
      typingUsers: {
        ...state.typingUsers,
        [conversationId]: { userId, timestamp: Date.now() },
      },
    }));

    // Auto-clear after 3 seconds
    setTimeout(() => {
      set((state) => {
        const cur = state.typingUsers[conversationId];
        if (cur && cur.userId === userId && Date.now() - cur.timestamp >= 2900) {
          const next = { ...state.typingUsers };
          delete next[conversationId];
          return { typingUsers: next };
        }
        return state;
      });
    }, 3000);
  },

  onConversationUpdated: (conversation: ChatConversation) => {
    set((state) => {
      const exists = state.conversations.some((c) => c.id === conversation.id);
      const newConvs = exists
        ? state.conversations.map((c) =>
            c.id === conversation.id ? { ...c, ...conversation } : c,
          )
        : [conversation, ...state.conversations];
      return { conversations: newConvs };
    });
  },

  onConversationDeleted: (conversationId: string) => {
    set((state) => {
      const nextConvs = state.conversations.filter((c) => c.id !== conversationId);
      const nextMessages = { ...state.messages };
      delete nextMessages[conversationId];
      const nextHasMore = { ...state.hasMoreMessages };
      delete nextHasMore[conversationId];
      const nextTyping = { ...state.typingUsers };
      delete nextTyping[conversationId];
      const totalUnread = nextConvs.reduce(
        (acc, c) => acc + (c.unreadCount || 0),
        0,
      );
      const isCurrentActive = state.activeConversationId === conversationId;
      const isEditingDeleted = state.editingChannel?.id === conversationId;

      return {
        conversations: nextConvs,
        messages: nextMessages,
        hasMoreMessages: nextHasMore,
        typingUsers: nextTyping,
        totalUnread,
        activeConversationId: isCurrentActive ? null : state.activeConversationId,
        replyingToMessage: isCurrentActive ? null : state.replyingToMessage,
        isChannelDialogOpen: isEditingDeleted ? false : state.isChannelDialogOpen,
        editingChannel: isEditingDeleted ? null : state.editingChannel,
      };
    });
  },
}));
