"use client";

/**
 * AMLAK CRM — Colleague Chat & Topic Channels Page
 */

import * as React from "react";
import { ChatShell } from "@/components/chat/chat-shell";

export default function ChatPage() {
  return (
    <div className="flex flex-col flex-1 h-full min-h-0 overflow-hidden w-full">
      <ChatShell className="flex-1 min-h-0 h-full rounded-none md:rounded-2xl border-0 md:border shadow-none md:shadow-xs" />
    </div>
  );
}
