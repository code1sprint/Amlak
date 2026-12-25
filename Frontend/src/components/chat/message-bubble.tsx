"use client";

import * as React from "react";
import {
  Check,
  CheckCheck,
  FileText,
  Download,
  Copy,
  Pencil,
  Trash2,
  Ban,
  X,
  Loader2,
  Reply,
  Smile,
  Eye,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Bubble,
  BubbleContent,
  BubbleReactions,
} from "@/components/ui/bubble";
import {
  ChatBubble,
  ChatBubbleAvatar,
  ChatBubbleTimestamp,
} from "@/components/ui/chat-bubble";
import { VoicePlayer } from "@/components/chat/voice-player";
import { PropertyMessageCard } from "@/components/chat/property-message-card";
import {
  InternalLinkPreviews,
  LinkifiedText,
} from "@/components/chat/internal-link-preview";
import { extractInternalEntities } from "@/utils/internal-links";
import { useUserStore } from "@/store/user-store";
import { useChatStore } from "@/store/chat-store";
import {
  editMessage,
  deleteMessage,
  toggleMessageReaction,
} from "@/services/chat-service";
import { resolveMediaUrl } from "@/utils/media";
import { UserRole } from "@/types";
import type { ChatColleague, ChatMessage } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "🔥", "👏", "😮"];

interface MessageBubbleProps {
  message: ChatMessage;
  isMe: boolean;
  showSender?: boolean;
  isChannel?: boolean;
  channelMembers?: ChatColleague[];
}

export function MessageBubble({
  message,
  isMe,
  showSender,
  isChannel,
  channelMembers = [],
}: MessageBubbleProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const colleagues = useChatStore((s) => s.colleagues);
  const onMessageEdited = useChatStore((s) => s.onMessageEdited);
  const onMessageDeleted = useChatStore((s) => s.onMessageDeleted);
  const onMessageReaction = useChatStore((s) => s.onMessageReaction);
  const setReplyingToMessage = useChatStore((s) => s.setReplyingToMessage);

  const [isEditing, setIsEditing] = React.useState(false);
  const [editContent, setEditContent] = React.useState(message.content || "");
  const [isSavingEdit, setIsSavingEdit] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const isSeniorAdmin =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.MANAGER;

  const readerIds = React.useMemo(() => {
    const ids = message.readBy || [];
    return Array.from(new Set(ids.filter((id) => id !== message.senderId)));
  }, [message.readBy, message.senderId]);

  const deliveredIds = React.useMemo(() => {
    const ids = message.deliveredBy || [];
    return Array.from(new Set(ids.filter((id) => id !== message.senderId)));
  }, [message.deliveredBy, message.senderId]);

  const isRead = readerIds.length > 0;
  const isDelivered = isRead || deliveredIds.length > 0;

  const readReceiptDetails = React.useMemo(() => {
    if (!isChannel) return { seen: [], totalMembers: 0 };

    const memberMap = new Map<string, ChatColleague>();
    for (const member of channelMembers) {
      if (member.id !== message.senderId) {
        memberMap.set(member.id, member);
      }
    }
    for (const col of colleagues) {
      if (col.id !== message.senderId && !memberMap.has(col.id)) {
        memberMap.set(col.id, col);
      }
    }

    const seen = readerIds.map((uid) => {
      const isCurrent = Boolean(currentUser && uid === currentUser.id);
      const member = memberMap.get(uid);
      return {
        id: uid,
        name: isCurrent ? "شما" : member?.fullName || "همکار",
        avatar: isCurrent ? currentUser?.avatar || "" : member?.avatar || "",
        isMe: isCurrent,
        isOnline: isCurrent ? true : Boolean(member?.isOnline),
      };
    });

    const totalMembers = channelMembers.filter(
      (m) => m.id !== message.senderId,
    ).length;

    return { seen, totalMembers: Math.max(totalMembers, seen.length) };
  }, [isChannel, channelMembers, colleagues, currentUser, message.senderId, readerIds]);

  const tickTitle = isRead
    ? isChannel
      ? `خوانده شده توسط ${readerIds.length} نفر`
      : "خوانده شده"
    : isDelivered
      ? "تحویل گرفته شده"
      : "ارسال شده";

  const tickIcon = isRead ? (
    <CheckCheck className="h-3.5 w-3.5 text-blue-300 dark:text-blue-400" />
  ) : isDelivered ? (
    <CheckCheck className="h-3.5 w-3.5 opacity-60" />
  ) : (
    <Check className="h-3.5 w-3.5 opacity-75" />
  );

  const reactionUsers = React.useMemo(() => {
    if (!message.reactions || message.reactions.length === 0) return [];
    const list: {
      userId: string;
      name: string;
      avatar?: string;
      emoji: string;
      isMe: boolean;
    }[] = [];

    for (const rx of message.reactions) {
      for (const uid of rx.userIds) {
        const isCurrent = Boolean(currentUser && uid === currentUser.id);
        const colleague = colleagues.find((c) => c.id === uid);
        const name = isCurrent
          ? "شما"
          : colleague?.fullName ||
            (uid === message.senderId ? message.senderName : "همکار");
        const avatar = isCurrent
          ? currentUser?.avatar || ""
          : colleague?.avatar ||
            (uid === message.senderId ? message.senderAvatar : "");

        list.push({
          userId: uid,
          name,
          avatar,
          emoji: rx.emoji,
          isMe: isCurrent,
        });
      }
    }
    return list;
  }, [
    message.reactions,
    colleagues,
    currentUser,
    message.senderId,
    message.senderName,
    message.senderAvatar,
  ]);

  const timeString = React.useMemo(() => {
    try {
      const d = new Date(message.createdAt);
      return new Intl.DateTimeFormat("fa-IR", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(d);
    } catch {
      return "";
    }
  }, [message.createdAt]);

  const hasPreviews = React.useMemo(() => {
    if (message.type === "PROPERTY_CARD") return true;
    if (message.type === "TEXT" && message.content) {
      return extractInternalEntities(message.content).length > 0;
    }
    return false;
  }, [message.content, message.type]);

  const handleStartEdit = () => {
    setEditContent(message.content);
    setIsEditing(true);
  };

  const handleSaveEdit = async () => {
    if (!editContent.trim()) {
      toast.error("متن پیام نمی‌تواند خالی باشد");
      return;
    }
    setIsSavingEdit(true);
    try {
      const updated = await editMessage(message.id, editContent.trim());
      onMessageEdited(updated);
      setIsEditing(false);
      toast.success("پیام با موفقیت ویرایش شد");
    } catch (err: any) {
      toast.error(err?.message || "خطا در ویرایش پیام");
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteMessage(message.id);
      onMessageDeleted(message.conversationId, message.id);
      toast.success("پیام حذف شد");
    } catch (err: any) {
      toast.error(err?.message || "خطا در حذف پیام");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleReaction = async (emoji: string) => {
    if (!currentUser) return;

    // Optimistically allow only ONE reaction per user per message
    const currentReactions = message.reactions || [];
    let alreadyHadSame = false;
    const optimisticList: typeof currentReactions = [];

    for (const rx of currentReactions) {
      const remainingUsers = rx.userIds.filter((u) => {
        if (u === currentUser.id) {
          if (rx.emoji === emoji) alreadyHadSame = true;
          return false;
        }
        return true;
      });
      if (remainingUsers.length > 0) {
        optimisticList.push({ ...rx, userIds: remainingUsers });
      }
    }

    if (!alreadyHadSame) {
      const existing = optimisticList.find((r) => r.emoji === emoji);
      if (existing) {
        existing.userIds = [...existing.userIds, currentUser.id];
      } else {
        optimisticList.push({ emoji, userIds: [currentUser.id] });
      }
    }

    onMessageReaction(message.conversationId, message.id, optimisticList);

    try {
      const updatedReactions = await toggleMessageReaction(message.id, emoji);
      onMessageReaction(message.conversationId, message.id, updatedReactions);
    } catch {
      // Rollback on failure
      onMessageReaction(message.conversationId, message.id, currentReactions);
    }
  };

  const handleScrollToReplied = (targetId: string) => {
    const el = document.getElementById(`msg-${targetId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-primary", "rounded-2xl");
      setTimeout(() => {
        el.classList.remove("ring-2", "ring-primary");
      }, 1400);
    }
  };

  return (
    <ChatBubble
      id={`msg-${message.id}`}
      variant={isMe ? "sent" : "received"}
      className="transition-all duration-300"
    >
      {!isMe && showSender && (
        <ChatBubbleAvatar
          src={resolveMediaUrl(message.senderAvatar || "")}
          fallback={message.senderName ? message.senderName.slice(0, 2) : "هم"}
          className="mt-0.5"
        />
      )}

      <div className="flex flex-col gap-0.5 max-w-full">
        <ContextMenu>
          <ContextMenuTrigger className="block">
            <Bubble
              variant={
                message.isDeleted
                  ? "destructive"
                  : isMe
                    ? "sent"
                    : "received"
              }
              align={isMe ? "end" : "start"}
              className={cn(
                message.type === "IMAGE" && !message.isDeleted && "p-1.5",
                hasPreviews && !message.isDeleted && "p-1.5 sm:p-2",
                !message.isDeleted &&
                  message.reactions &&
                  message.reactions.length > 0 &&
                  "pb-5 mb-3.5 min-w-[5rem]",
              )}
              style={
                isMe && !message.isDeleted
                  ? {
                      backgroundColor: "var(--chat-sent-bg, var(--primary))",
                      color: "var(--chat-sent-fg, var(--primary-foreground))",
                    }
                  : undefined
              }
            >
              {/* Sender Name Inside Bubble */}
              {!isMe && showSender && message.senderName && !message.isDeleted && (
                <span className="text-[11px] font-bold text-primary block truncate mb-0.5 leading-tight">
                  {message.senderName}
                </span>
              )}

              {/* Replying To Quote Preview Card */}
              {message.replyTo && !message.isDeleted && (
                <div
                  onClick={() => handleScrollToReplied(message.replyTo!.id)}
                  className={cn(
                    "mb-1 px-2 py-1 rounded-l-lg rounded-r-none border-r-2 text-right cursor-pointer select-none transition-colors",
                    isMe
                      ? "bg-white/20 hover:bg-white/25 border-white text-white"
                      : "bg-primary/10 hover:bg-primary/15 border-primary text-foreground",
                  )}
                >
                  <p
                    className={cn(
                      "text-[11px] font-bold truncate",
                      isMe ? "text-white" : "text-primary",
                    )}
                  >
                    {message.replyTo.senderName}
                  </p>
                  <p
                    className={cn(
                      "text-[11px] truncate line-clamp-1",
                      isMe ? "text-white/85" : "text-muted-foreground",
                    )}
                  >
                    {message.replyTo.content || "پیام"}
                  </p>
                </div>
              )}

              <BubbleContent>

              {message.isDeleted ? (
                /* Deleted Message Notice */
                <div className="flex items-center gap-1.5 py-0.5 text-xs italic text-muted-foreground select-none">
                  <Ban className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  <span>این پیام حذف شده است</span>
                </div>
              ) : isEditing ? (
                /* Inline Message Editing Form */
                <div
                  className="flex flex-col gap-2 min-w-[200px] sm:min-w-[260px] py-1 text-foreground"
                  onClick={(e) => e.stopPropagation()}
                >
                  <textarea
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSaveEdit();
                      } else if (e.key === "Escape") {
                        setIsEditing(false);
                      }
                    }}
                    rows={2}
                    className="w-full text-xs sm:text-sm bg-background text-foreground border rounded-xl p-2 resize-none outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setIsEditing(false)}
                      className="h-7 px-2 text-xs rounded-lg text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5 mr-1" />
                      انصراف
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleSaveEdit}
                      disabled={isSavingEdit || !editContent.trim()}
                      className="h-7 px-2.5 text-xs rounded-lg bg-primary text-primary-foreground hover:bg-primary/90"
                    >
                      {isSavingEdit ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5 mr-1" />
                      )}
                      ذخیره
                    </Button>
                  </div>
                </div>
              ) : (
                /* Standard Message Content by Type */
                <>
                  {message.type === "TEXT" && (
                    <div className="flex flex-col w-full max-w-[320px] sm:max-w-[340px]">
                      {message.content && (
                        <p className="text-xs sm:text-sm whitespace-pre-wrap leading-snug break-words px-1 py-0.5">
                          <LinkifiedText text={message.content} isMe={isMe} />
                        </p>
                      )}
                      <InternalLinkPreviews content={message.content} isMe={isMe} />
                    </div>
                  )}

                  {message.type === "IMAGE" && (
                    <div className="flex flex-col gap-1.5">
                      {message.metadata?.fileUrl && (
                        <a
                          href={resolveMediaUrl(message.metadata.fileUrl)}
                          target="_blank"
                          rel="noreferrer"
                          className="overflow-hidden rounded-xl block max-w-[280px]"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={resolveMediaUrl(message.metadata.fileUrl)}
                            alt="تصویر ارسالی"
                            className="max-h-60 w-auto rounded-xl object-cover hover:opacity-90 transition-opacity"
                          />
                        </a>
                      )}
                      {message.content && (
                        <p className="text-xs sm:text-sm px-1 whitespace-pre-wrap break-words">
                          <LinkifiedText text={message.content} isMe={isMe} />
                        </p>
                      )}
                      <InternalLinkPreviews content={message.content} isMe={isMe} />
                    </div>
                  )}

                  {message.type === "VOICE" && (
                    <div className="flex flex-col gap-1">
                      {message.metadata?.fileUrl && (
                        <VoicePlayer
                          src={resolveMediaUrl(message.metadata.fileUrl)}
                          duration={message.metadata.duration}
                          isMe={isMe}
                        />
                      )}
                    </div>
                  )}

                  {message.type === "PROPERTY_CARD" && message.metadata && (
                    <div className="flex flex-col w-full max-w-[320px] sm:max-w-[340px] gap-1">
                      <PropertyMessageCard metadata={message.metadata} isMe={isMe} />
                      {message.content && (
                        <p className="text-xs sm:text-sm whitespace-pre-wrap break-words mt-1 px-1">
                          {message.content}
                        </p>
                      )}
                    </div>
                  )}

                  {message.type === "FILE" && message.metadata && (
                    <div className="flex items-center gap-3 py-1 px-2 rounded-xl bg-black/5 dark:bg-white/5 max-w-[260px]">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">
                          {message.metadata.fileName || "فایل پیوست"}
                        </p>
                        {message.metadata.fileSize && (
                          <p className="text-[10px] text-muted-foreground font-mono">
                            {(message.metadata.fileSize / 1024 / 1024).toFixed(1)} MB
                          </p>
                        )}
                      </div>
                      {message.metadata.fileUrl && (
                        <a
                          href={resolveMediaUrl(message.metadata.fileUrl)}
                          download={message.metadata.fileName || true}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-muted-foreground hover:text-foreground"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      )}
                    </div>
                  )}
                </>
              )}
              </BubbleContent>

              {/* Time & Read Status */}
              {!isEditing && (
                <ChatBubbleTimestamp
                  timestamp={timeString}
                  className={cn(
                    "relative z-1 shrink-0",
                    message.isDeleted
                      ? "text-muted-foreground/60"
                      : isMe
                        ? "text-white/80"
                        : "text-muted-foreground",
                  )}
                >
                  {message.isEdited && !message.isDeleted && (
                    <span className="text-[9px] font-sans opacity-80 mr-0.5">
                      (ویرایش شده)
                    </span>
                  )}
                  {isMe && !message.isDeleted && (
                    isChannel ? (
                      <Popover>
                        <PopoverTrigger
                          type="button"
                          onClick={(e) => e.stopPropagation()}
                          title={tickTitle}
                          aria-label={tickTitle}
                          className="inline-flex items-center cursor-pointer hover:opacity-100 transition-opacity"
                        >
                          {tickIcon}
                        </PopoverTrigger>
                        <PopoverContent
                          side="top"
                          align="end"
                          className="w-56 p-2.5 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div>
                            <div className="flex items-center justify-between text-[11px] font-semibold text-foreground pb-1 border-b mb-1">
                              <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                                <CheckCheck className="h-3.5 w-3.5" />
                                دیده شده توسط
                              </span>
                              <span className="text-[10px] text-muted-foreground">
                                {readReceiptDetails.seen.length}
                                {readReceiptDetails.totalMembers > 0
                                  ? ` / ${readReceiptDetails.totalMembers}`
                                  : ""}
                              </span>
                            </div>
                            {readReceiptDetails.seen.length === 0 ? (
                              <p className="text-[11px] text-muted-foreground px-1 py-1">
                                هنوز کسی این پیام را ندیده است
                              </p>
                            ) : (
                              <div className="flex flex-col gap-0.5 max-h-40 overflow-y-auto">
                                {readReceiptDetails.seen.map((u) => (
                                  <div
                                    key={u.id}
                                    className="flex items-center justify-between gap-2 px-1 py-1 rounded-md hover:bg-muted/60"
                                  >
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <Avatar className="h-5 w-5 shrink-0 border">
                                        <AvatarImage src={resolveMediaUrl(u.avatar)} />
                                        <AvatarFallback className="text-[8px]">
                                          {u.name.slice(0, 2)}
                                        </AvatarFallback>
                                      </Avatar>
                                      <span className="text-[11px] truncate">
                                        {u.name}
                                      </span>
                                    </div>
                                    {u.isOnline && (
                                      <span
                                        className="h-1.5 w-1.5 rounded-full bg-emerald-500 shrink-0"
                                        title="آنلاین"
                                      />
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </PopoverContent>
                      </Popover>
                    ) : (
                      <span
                        title={tickTitle}
                        aria-label={tickTitle}
                        className="inline-flex items-center"
                      >
                        {tickIcon}
                      </span>
                    )
                  )}
                </ChatBubbleTimestamp>
              )}

              {/* Reaction Badges Attached Directly Inside Bubble */}
              {!message.isDeleted && message.reactions && message.reactions.length > 0 && (
                <BubbleReactions
                  placement="attached"
                  align="start"
                  className={cn(
                    "border shadow-xs",
                    isMe
                      ? "text-white border-white/20"
                      : "bg-white dark:bg-muted text-foreground border-border/80",
                  )}
                  style={
                    isMe
                      ? {
                          backgroundColor:
                            "var(--chat-sent-secondary, var(--brand-secondary))",
                        }
                      : undefined
                  }
                >
                  {message.reactions.map((rx) => {
                    const hasMyReaction =
                      Boolean(currentUser && rx.userIds.includes(currentUser.id));
                    return (
                      <button
                        key={rx.emoji}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleToggleReaction(rx.emoji);
                        }}
                        className={cn(
                          "flex items-center gap-1 text-[11px] px-1 py-0.5 rounded-full transition-transform active:scale-95 cursor-pointer select-none bg-transparent",
                          isMe ? "text-white" : "text-foreground",
                          hasMyReaction && "font-bold",
                        )}
                        title={`${rx.userIds.length} واکنش`}
                      >
                        <span className="text-xs leading-none">{rx.emoji}</span>
                        {rx.userIds.length > 1 && (
                          <span className="text-[10px] font-mono leading-none opacity-90">
                            {rx.userIds.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </BubbleReactions>
              )}
            </Bubble>
          </ContextMenuTrigger>

          {/* Context Menu on right click / long press */}
          {!message.isDeleted && !isEditing && (
            <ContextMenuContent className="w-56 text-right p-1" dir="rtl">
              {/* Quick Reactions Bar */}
              <div className="flex items-center justify-between px-1.5 py-1 mb-1 border-b">
                {QUICK_REACTIONS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => void handleToggleReaction(emoji)}
                    className="h-7 w-7 flex items-center justify-center rounded-lg hover:bg-muted text-base transition-transform active:scale-125"
                    title={emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>

              {/* Read Receipts in Channels */}
              {isChannel && (
                <div className="px-1.5 py-1 mb-1 border-b">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground px-1 pb-1">
                    <span className="flex items-center gap-1">
                      <Eye className="h-3 w-3" />
                      دیده شده توسط
                    </span>
                    <span>
                      {readReceiptDetails.seen.length}
                      {readReceiptDetails.totalMembers > 0
                        ? ` / ${readReceiptDetails.totalMembers}`
                        : ""}
                    </span>
                  </div>
                  {readReceiptDetails.seen.length === 0 ? (
                    <p className="text-[11px] text-muted-foreground px-1.5 py-0.5">
                      هنوز کسی ندیده است
                    </p>
                  ) : (
                    <div className="flex flex-col gap-0.5 max-h-28 overflow-y-auto pr-0.5">
                      {readReceiptDetails.seen.map((u) => (
                        <div
                          key={`seen-${u.id}`}
                          className="flex items-center justify-between gap-2 px-1.5 py-0.5 rounded-md text-[11px]"
                        >
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Avatar className="h-4 w-4 shrink-0 border">
                              <AvatarImage src={resolveMediaUrl(u.avatar)} />
                              <AvatarFallback className="text-[7px]">
                                {u.name.slice(0, 2)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="truncate">{u.name}</span>
                          </div>
                          <CheckCheck className="h-3 w-3 text-blue-500 shrink-0" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Reactions List of Users */}
              {reactionUsers.length > 0 && (
                <div className="px-1.5 py-1 mb-1 border-b">
                  <div className="flex items-center justify-between text-[10px] font-semibold text-muted-foreground px-1 pb-1">
                    <span className="flex items-center gap-1">
                      <Smile className="h-3 w-3" />
                      واکنش‌ها
                    </span>
                    <span>{reactionUsers.length}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 max-h-32 overflow-y-auto pr-0.5">
                    {reactionUsers.map((item, idx) => (
                      <div
                        key={`${item.userId}-${item.emoji}-${idx}`}
                        className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-md hover:bg-muted/60 transition-colors text-xs"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Avatar className="h-4.5 w-4.5 text-[9px] shrink-0 border">
                            <AvatarImage src={resolveMediaUrl(item.avatar || "")} />
                            <AvatarFallback className="text-[7px]">
                              {item.name ? item.name.slice(0, 2) : "هم"}
                            </AvatarFallback>
                          </Avatar>
                          <span
                            className={cn(
                              "text-[11px] truncate",
                              item.isMe
                                ? "font-bold text-primary"
                                : "text-foreground",
                            )}
                          >
                            {item.name}
                          </span>
                        </div>
                        <span className="text-xs shrink-0 select-none">
                          {item.emoji}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Reply */}
              <ContextMenuItem
                onClick={() => setReplyingToMessage(message)}
                className="gap-2 cursor-pointer text-xs"
              >
                <Reply className="h-3.5 w-3.5 text-muted-foreground" />
                <span>پاسخ (ریپلای)</span>
              </ContextMenuItem>

              {/* Copy Text */}
              {message.type === "TEXT" && (
                <ContextMenuItem
                  onClick={() => {
                    void navigator.clipboard.writeText(message.content);
                    toast.success("متن پیام کپی شد");
                  }}
                  className="gap-2 cursor-pointer text-xs"
                >
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>کپی متن</span>
                </ContextMenuItem>
              )}

              {/* Edit */}
              {isMe && message.type === "TEXT" && (
                <ContextMenuItem
                  onClick={handleStartEdit}
                  className="gap-2 cursor-pointer text-xs"
                >
                  <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>ویرایش پیام</span>
                </ContextMenuItem>
              )}

              {/* Delete */}
              {(isMe || isSeniorAdmin) && (
                <>
                  <ContextMenuSeparator />
                  <ContextMenuItem
                    onClick={handleDelete}
                    disabled={isDeleting}
                    variant="destructive"
                    className="gap-2 cursor-pointer text-xs text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>حذف پیام</span>
                  </ContextMenuItem>
                </>
              )}
            </ContextMenuContent>
          )}
        </ContextMenu>
      </div>
    </ChatBubble>
  );
}
