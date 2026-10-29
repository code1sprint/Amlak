"use client";

import * as React from "react";
import { ConversationList } from "@/components/chat/conversation-list";
import { MessageArea } from "@/components/chat/message-area";
import { ChannelDialog } from "@/components/chat/channel-dialog";
import { useChatStore } from "@/store/chat-store";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";

interface ChatShellProps {
  className?: string;
  isCompact?: boolean;
}

export function ChatShell({ className, isCompact }: ChatShellProps) {
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const setActiveConversationId = useChatStore((s) => s.setActiveConversationId);
  const isMobile = useIsMobile();

  const isSingleColumn = Boolean(isCompact || isMobile);

  return (
    <div
      className={cn(
        "flex h-full min-h-0 w-full overflow-hidden rounded-none md:rounded-2xl border-0 md:border bg-card shadow-none md:shadow-xs",
        className,
      )}
      dir="rtl"
    >
      {/* Sidebar List */}
      <div
        className={cn(
          "h-full min-h-0 transition-all duration-200 overflow-hidden",
          isSingleColumn
            ? activeConversationId
              ? "hidden"
              : "w-full flex-1"
            : "w-80 shrink-0",
        )}
      >
        <ConversationList
          onSelectConversation={() => {
            // Selected conversation automatically updates store and view
          }}
        />
      </div>

      {/* Main Messages View */}
      <div
        className={cn(
          "h-full min-h-0 flex flex-col overflow-hidden",
          isSingleColumn
            ? !activeConversationId
              ? "hidden"
              : "w-full flex-1"
            : "flex-1",
        )}
      >
        <MessageArea
          onBack={
            isSingleColumn && activeConversationId
              ? () => setActiveConversationId(null)
              : undefined
          }
        />
      </div>

      {/* Dialog for senior admin channel management */}
      <ChannelDialog />
    </div>
  );
}
