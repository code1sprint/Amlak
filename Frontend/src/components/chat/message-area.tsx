"use client";

import * as React from "react";
import {
  Send,
  Mic,
  Image as ImageIcon,
  Paperclip,
  Building2,
  ChevronRight,
  Hash,
  Loader2,
  Settings2,
  Reply,
  X,
  Palette,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useAgency } from "@/components/agency-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MessageBubble } from "@/components/chat/message-bubble";
import { VoiceRecorder } from "@/components/chat/voice-recorder";
import { ChannelIcon } from "@/components/chat/channel-icon";
import { ChatDoodleWallpaper } from "@/components/chat/chat-doodle-wallpaper";
import { ChatThemeDialog } from "@/components/chat/chat-theme-dialog";
import { getChatTheme } from "@/constants/chat-themes";
import { useChatStore } from "@/store/chat-store";
import { useUserStore } from "@/store/user-store";
import { sendMessage, uploadChatAttachment } from "@/services/chat-service";
import { resolveMediaUrl } from "@/utils/media";
import { extractInternalEntities } from "@/utils/internal-links";
import { apiRequest } from "@/services/http-client";
import { UserRole } from "@/types";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MessageAreaProps {
  onBack?: () => void;
}

export function MessageArea({ onBack }: MessageAreaProps) {
  const { agency } = useAgency();
  const currentUser = useUserStore((s) => s.currentUser);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const conversations = useChatStore((s) => s.conversations);
  const messagesMap = useChatStore((s) => s.messages);
  const typingUsers = useChatStore((s) => s.typingUsers);
  const loadingMessages = useChatStore((s) => s.loadingMessages);
  const fetchMessages = useChatStore((s) => s.fetchMessages);
  const sendTyping = useChatStore((s) => s.sendTyping);
  const colleagues = useChatStore((s) => s.colleagues);
  const setChannelDialogOpen = useChatStore((s) => s.setChannelDialogOpen);
  const replyingToMessage = useChatStore((s) => s.replyingToMessage);
  const setReplyingToMessage = useChatStore((s) => s.setReplyingToMessage);
  const chatThemeId = useChatStore((s) => s.chatThemeId);
  const doodleOpacity = useChatStore((s) => s.doodleOpacity);
  const hasMore = useChatStore((s) =>
    activeConversationId ? Boolean(s.hasMoreMessages[activeConversationId]) : false,
  );

  const { resolvedTheme, forcedTheme } = useTheme();
  const isDark = (forcedTheme ?? resolvedTheme) === "dark";
  const activeTheme = getChatTheme(chatThemeId);

  const isSeniorAdmin =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.MANAGER;

  const [text, setText] = React.useState("");
  const typingEntities = React.useMemo(() => extractInternalEntities(text), [text]);
  const [isRecordingVoice, setIsRecordingVoice] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [isThemeDialogOpen, setIsThemeDialogOpen] = React.useState(false);
  const [isPropertyPickerOpen, setIsPropertyPickerOpen] = React.useState(false);
  const [propertySearch, setPropertySearch] = React.useState("");
  const [properties, setProperties] = React.useState<any[]>([]);
  const [loadingProperties, setLoadingProperties] = React.useState(false);

  const scrollRef = React.useRef<HTMLDivElement | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);
  const imageInputRef = React.useRef<HTMLInputElement | null>(null);

  const activeConversation = conversations.find(
    (c) => c.id === activeConversationId,
  );
  const messages = activeConversationId
    ? messagesMap[activeConversationId] || []
    : [];

  const isChannel = activeConversation?.type === "CHANNEL";

  const canEditChannel = Boolean(
    isChannel &&
      activeConversation &&
      (isSeniorAdmin || activeConversation.createdBy === currentUser?.id),
  );

  const channelMembers = React.useMemo(() => {
    if (!isChannel || !activeConversation) return [];

    const allowed = activeConversation.allowedRoles;
    const eligibleStaff =
      !allowed || allowed.length === 0
        ? colleagues
        : colleagues.filter(
            (u) =>
              allowed.includes(u.role) ||
              activeConversation.participants?.includes(u.id),
          );

    const isCurrentEligible =
      !allowed ||
      allowed.length === 0 ||
      (currentUser &&
        (allowed.includes(currentUser.role) ||
          activeConversation.participants?.includes(currentUser.id)));

    const isCurrentInList =
      currentUser && eligibleStaff.some((u) => u.id === currentUser.id);

    if (currentUser && !isCurrentInList && isCurrentEligible) {
      return [
        {
          id: currentUser.id,
          fullName: currentUser.name,
          role: currentUser.role,
          avatar: currentUser.avatar || "",
          isOnline: true,
        },
        ...eligibleStaff,
      ];
    }

    return eligibleStaff;
  }, [isChannel, activeConversation, colleagues, currentUser]);

  const channelStats = React.useMemo(() => {
    if (!isChannel || !activeConversation) return { total: 0, online: 0 };

    const onlineCount = channelMembers.filter((u) => u.isOnline).length;
    return {
      total: Math.max(channelMembers.length, activeConversation.participants?.length || 1),
      online: Math.max(onlineCount, 1),
    };
  }, [isChannel, activeConversation, channelMembers]);

  // Auto-scroll to bottom on messages update
  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, activeConversationId]);

  const handleSendText = async () => {
    if (!activeConversationId || !text.trim() || isUploading) return;
    const content = text.trim();
    const replyId = replyingToMessage?.id;
    setText("");
    setReplyingToMessage(null);

    try {
      await sendMessage(activeConversationId, {
        type: "TEXT",
        content,
        replyToMessageId: replyId,
      });
    } catch (err: any) {
      toast.error(err?.message || "خطا در ارسال پیام");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSendText();
    } else {
      if (activeConversationId) {
        sendTyping(activeConversationId);
      }
    }
  };

  const handleSendVoice = async (audioBlob: Blob, durationSeconds: number) => {
    if (!activeConversationId) return;
    const replyId = replyingToMessage?.id;
    setReplyingToMessage(null);
    setIsRecordingVoice(false);
    setIsUploading(true);

    try {
      let ext = "webm";
      if (audioBlob.type.includes("mp4")) ext = "m4a";
      else if (audioBlob.type.includes("ogg")) ext = "ogg";

      const filename = `voice_${Date.now()}.${ext}`;
      const uploaded = await uploadChatAttachment(
        audioBlob,
        filename,
        activeConversationId,
        durationSeconds,
      );

      await sendMessage(activeConversationId, {
        type: "VOICE",
        content: "",
        replyToMessageId: replyId,
        metadata: {
          fileUrl: uploaded.fileUrl,
          duration: durationSeconds,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType || audioBlob.type,
        },
      });
    } catch {
      toast.error("خطا در ارسال پیام صوتی");
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "IMAGE" | "FILE",
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeConversationId) return;

    // Check size limit: max 15MB
    if (file.size > 15 * 1024 * 1024) {
      toast.error("حجم فایل ارسالی نباید بیش از ۱۵ مگابایت باشد");
      return;
    }

    const replyId = replyingToMessage?.id;
    setReplyingToMessage(null);
    setIsUploading(true);
    try {
      const uploaded = await uploadChatAttachment(
        file,
        file.name,
        activeConversationId,
      );

      await sendMessage(activeConversationId, {
        type: type === "IMAGE" ? "IMAGE" : "FILE",
        content: type === "FILE" ? file.name : "",
        replyToMessageId: replyId,
        metadata: {
          fileUrl: uploaded.fileUrl,
          fileName: file.name,
          fileSize: uploaded.fileSize,
          mimeType: uploaded.mimeType,
        },
      });
    } catch {
      toast.error("خطا در آپلود و ارسال فایل");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  // Search properties to share card
  const searchProperties = async () => {
    setLoadingProperties(true);
    try {
      const res = await apiRequest<any>("/api/v1/properties", {
        query: { search: propertySearch, limit: 10 },
      });
      setProperties(res.items || res.data || []);
    } catch {
      // ignore
    } finally {
      setLoadingProperties(false);
    }
  };

  const handleShareProperty = async (prop: any) => {
    if (!activeConversationId) return;
    const replyId = replyingToMessage?.id;
    setReplyingToMessage(null);
    setIsPropertyPickerOpen(false);

    try {
      await sendMessage(activeConversationId, {
        type: "PROPERTY_CARD",
        content: `فایل ملکی: ${prop.title || prop.code}`,
        replyToMessageId: replyId,
        metadata: {
          propertyId: prop.id,
          propertyCode: prop.code,
          propertyTitle: prop.title,
          propertyPrice: prop.price || prop.salePrice || prop.totalPrice,
          propertyImage: prop.images?.[0] || prop.thumbnail || "",
        },
      });
    } catch {
      toast.error("خطا در ارسال کارت ملک");
    }
  };

  if (!activeConversation) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-muted-foreground bg-muted/20 relative">
        {onBack && (
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={onBack}
            className="absolute top-3 right-3 h-8 w-8 shrink-0"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        )}
        <div className="h-14 w-14 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mb-4">
          <Send className="h-6 w-6 rotate-180" />
        </div>
        <h3 className="text-sm font-semibold text-foreground">
          پیام‌رسان داخلی همکاران {agency.name}
        </h3>
        <p className="text-xs text-muted-foreground max-w-xs mt-1">
          یک گفتگو یا کانال موضوعی را از سایدبار انتخاب کنید تا تبادل پیام و فایل آغاز شود.
        </p>
      </div>
    );
  }

  const isTyping = Boolean(typingUsers[activeConversation.id]);

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-background overflow-hidden relative">
      {/* Header */}
      <div className="px-4 py-3 border-b flex items-center justify-between bg-card shrink-0 z-10 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={onBack}
              className="h-8 w-8 -mr-1 shrink-0"
            >
              <ChevronRight className="h-5 w-5" />
            </Button>
          )}

          <div
            className={cn("relative shrink-0", canEditChannel && "cursor-pointer")}
            onClick={
              canEditChannel
                ? () => setChannelDialogOpen(true, activeConversation)
                : undefined
            }
          >
            {isChannel ? (
              <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold hover:scale-105 transition-transform">
                <ChannelIcon iconId={activeConversation.icon} className="h-5 w-5" />
              </div>
            ) : (
              <>
                <Avatar className="h-10 w-10 rounded-2xl border">
                  <AvatarImage
                    src={resolveMediaUrl(activeConversation.targetUser?.avatar || "")}
                  />
                  <AvatarFallback className="rounded-2xl text-xs">
                    {activeConversation.title.slice(0, 2)}
                  </AvatarFallback>
                </Avatar>
                {activeConversation.targetUser?.isOnline && (
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
                )}
              </>
            )}
          </div>

          <div className="flex flex-col min-w-0">
            <h3 className="text-sm font-semibold truncate max-w-[200px] sm:max-w-xs md:max-w-md">
              {activeConversation.title}
            </h3>
            {isChannel ? (
              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 leading-none mt-1">
                <span>{channelStats.total} عضو</span>
                <span className="text-muted-foreground/40">•</span>
                <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" />
                  {channelStats.online} آنلاین
                </span>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {activeConversation.targetUser?.isOnline ? "آنلاین" : "آفلاین"}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Chat Theme Customizer Button */}
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setIsThemeDialogOpen(true)}
            className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl"
            title="انتخاب تم و پس‌زمینه گفتگو"
          >
            <Palette className="h-4 w-4" />
            <span className="hidden sm:inline">تم چت</span>
          </Button>

          {/* Action side of header: Edit Channel Button for managers */}
          {isChannel && canEditChannel && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setChannelDialogOpen(true, activeConversation)}
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-xl"
              title="ویرایش اطلاعات کانال"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">ویرایش کانال</span>
            </Button>
          )}
        </div>
      </div>

      {/* Messages Viewport + Floating Composer Wrapper */}
      <div
        className="flex-1 flex flex-col min-h-0 relative overflow-hidden transition-colors duration-300"
        style={
          {
            backgroundColor: isDark ? activeTheme.bgDark : activeTheme.bgLight,
            "--chat-sent-bg": activeTheme.sentBubbleBg,
            "--chat-sent-fg": activeTheme.sentBubbleFg,
            "--chat-sent-secondary": activeTheme.sentBubbleSecondary,
          } as React.CSSProperties
        }
      >
        {/* Architectural Doodle Pattern Overlay (pinned behind messages & floating input) */}
        <ChatDoodleWallpaper theme={activeTheme} opacity={doodleOpacity} />

        {/* Messages Scroll Area */}
        <div
          ref={scrollRef}
          className="relative z-1 flex-1 overflow-y-auto p-4 pb-0 flex flex-col gap-3 min-h-0 overscroll-contain"
        >
        {hasMore && (
          <div className="flex justify-center pb-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => fetchMessages(activeConversation.id, true)}
              disabled={loadingMessages}
              className="text-xs text-muted-foreground h-7"
            >
              {loadingMessages ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                "بارگذاری پیام‌های قدیمی‌تر..."
              )}
            </Button>
          </div>
        )}

        {messages.map((m) => (
          <MessageBubble
            key={m.id}
            message={m}
            isMe={m.senderId === currentUser?.id}
            showSender={isChannel}
            isChannel={isChannel}
            channelMembers={channelMembers}
          />
        ))}

        {isTyping && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse px-2 py-1">
            <span className="inline-block h-2 w-2 rounded-full bg-primary/60" />
            <span>همکار در حال نوشتن...</span>
          </div>
        )}

        {/* Real spacer so flex-col overflow containers never collapse bottom gap */}
        <div
          aria-hidden="true"
          className={cn(
            "shrink-0 transition-[height] duration-150",
            replyingToMessage
              ? "h-[calc(9.25rem+env(safe-area-inset-bottom))]"
              : "h-[calc(5.75rem+env(safe-area-inset-bottom))]",
          )}
        />
      </div>

      {/* Floating Bottom Bar / Input Area */}
      <div className="absolute inset-x-0 bottom-0 p-3 pt-2 bg-transparent pointer-events-none space-y-2 z-20 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        {/* Reply preview bar */}
        {replyingToMessage && (
          <div className="pointer-events-auto flex items-center justify-between gap-3 px-3 py-2 bg-background/85 backdrop-blur-md border border-primary/20 rounded-xl text-xs shadow-md animate-in fade-in-50 slide-in-from-bottom-1">
            <div className="flex items-center gap-2 min-w-0">
              <Reply className="h-4 w-4 text-primary shrink-0" />
              <div className="min-w-0">
                <span className="font-semibold text-primary block truncate">
                  پاسخ به {replyingToMessage.senderName || "همکار"}:
                </span>
                <span className="text-muted-foreground truncate block text-[11px]">
                  {replyingToMessage.type === "VOICE"
                    ? "🎤 پیام صوتی"
                    : replyingToMessage.type === "IMAGE"
                    ? "🖼️ تصویر"
                    : replyingToMessage.type === "FILE"
                    ? `📎 ${replyingToMessage.metadata?.fileName || "فایل پیوست"}`
                    : replyingToMessage.type === "PROPERTY_CARD"
                    ? `🏢 ${replyingToMessage.metadata?.propertyTitle || "کارت ملک"}`
                    : replyingToMessage.content || "..."}
                </span>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setReplyingToMessage(null)}
              className="h-6 w-6 text-muted-foreground hover:text-foreground shrink-0 rounded-lg hover:bg-muted"
              title="انصراف از پاسخ"
            >
              <X className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}

        {/* Live internal link detected indicator */}
        {typingEntities.length > 0 && !replyingToMessage && (
          <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 bg-background/85 backdrop-blur-md border border-primary/20 rounded-xl text-xs shadow-md animate-in fade-in-50 slide-in-from-bottom-1">
            <span className="flex h-2 w-2 rounded-full bg-primary" />
            <span className="text-[11px] text-muted-foreground truncate">
              پیش‌نمایش فعال شد:{" "}
              <strong className="text-foreground font-semibold">
                {typingEntities[0].pageMeta?.title ||
                  (typingEntities[0].type === "property"
                    ? "فایل ملکی"
                    : typingEntities[0].type === "article"
                    ? "مقاله آموزشی"
                    : typingEntities[0].type === "customer"
                    ? "پرونده مشتری"
                    : typingEntities[0].type === "deal"
                    ? "معامله / قرارداد"
                    : "صفحه داخلی")}
              </strong>
            </span>
          </div>
        )}

        {isRecordingVoice ? (
          <div className="pointer-events-auto">
            <VoiceRecorder
              onSend={handleSendVoice}
              onCancel={() => setIsRecordingVoice(false)}
              disabled={isUploading}
            />
          </div>
        ) : (
          <div className="pointer-events-auto relative flex items-end gap-1.5 p-1.5 rounded-2xl border border-border/60 bg-background/80 backdrop-blur-md focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/10 transition-all shadow-lg">
            {/* Hidden inputs for attachments */}
            <input
              type="file"
              ref={imageInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => handleFileUpload(e, "IMAGE")}
            />
            <input
              type="file"
              ref={fileInputRef}
              accept=".pdf,.doc,.docx,.xls,.xlsx,.zip"
              className="hidden"
              onChange={(e) => handleFileUpload(e, "FILE")}
            />

            {/* Attachments buttons inside input */}
            <div className="flex items-center shrink-0 self-end mb-0.5">
              {/* Mobile view: Single collapsed attachment icon inside input */}
              <div className="md:hidden">
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        type="button"
                        size="icon"
                        variant="ghost"
                        disabled={isUploading}
                        aria-label="افزودن پیوست"
                        className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted"
                      >
                        <Paperclip className="h-4 w-4" />
                      </Button>
                    }
                  />
                  <DropdownMenuContent
                    align="start"
                    side="top"
                    className="w-48 text-right font-medium text-xs p-1"
                    dir="rtl"
                  >
                    <DropdownMenuItem
                      onClick={() => imageInputRef.current?.click()}
                      className="flex items-center gap-2.5 cursor-pointer rounded-lg py-2"
                    >
                      <ImageIcon className="h-4 w-4 text-sky-500" />
                      <span>ارسال تصویر</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => fileInputRef.current?.click()}
                      className="flex items-center gap-2.5 cursor-pointer rounded-lg py-2"
                    >
                      <Paperclip className="h-4 w-4 text-emerald-500" />
                      <span>ارسال فایل و سند</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        setIsPropertyPickerOpen(true);
                        void searchProperties();
                      }}
                      className="flex items-center gap-2.5 cursor-pointer rounded-lg py-2"
                    >
                      <Building2 className="h-4 w-4 text-amber-500" />
                      <span>اشتراک کارت ملک</span>
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => setIsRecordingVoice(true)}
                      className="flex items-center gap-2.5 cursor-pointer rounded-lg py-2"
                    >
                      <Mic className="h-4 w-4 text-rose-500" />
                      <span>ارسال پیام صوتی</span>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Desktop view (md+): direct icon buttons inside input */}
              <div className="hidden md:flex items-center gap-0.5">
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => imageInputRef.current?.click()}
                  disabled={isUploading}
                  title="ارسال عکس"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted"
                >
                  <ImageIcon className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  title="ارسال فایل و سند"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>

                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => {
                    setIsPropertyPickerOpen(true);
                    void searchProperties();
                  }}
                  disabled={isUploading}
                  title="اشتراک‌گذاری کارت ملک"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted"
                >
                  <Building2 className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Expanding Textarea embedded inside unified input */}
            <div className="flex-1 min-w-0 py-0.5">
              <Textarea
                placeholder="پیام خود را بنویسید... (Enter برای ارسال)"
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                disabled={isUploading}
                className="w-full bg-transparent dark:bg-transparent disabled:bg-transparent dark:disabled:bg-transparent border-0 outline-none focus:outline-none focus:ring-0 focus-visible:ring-0 focus-visible:outline-none shadow-none text-xs py-1.5 px-2 resize-none max-h-32 min-h-[32px] placeholder:text-muted-foreground"
              />
            </div>

            {/* Embedded Action Buttons inside input: Mic & Send */}
            <div className="flex items-center gap-1 shrink-0 self-end mb-0.5">
              {!text.trim() && (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  onClick={() => setIsRecordingVoice(true)}
                  disabled={isUploading}
                  title="ارسال ویس"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground rounded-xl hover:bg-muted"
                >
                  <Mic className="h-4 w-4" />
                </Button>
              )}

              {/* Send Button INSIDE input container */}
              <Button
                type="button"
                size="icon"
                onClick={handleSendText}
                disabled={!text.trim() || isUploading}
                aria-label="ارسال پیام"
                className={cn(
                  "h-8 w-8 shrink-0 rounded-xl transition-all shadow-xs",
                  text.trim()
                    ? "bg-primary text-primary-foreground hover:bg-primary/90 scale-100"
                    : "opacity-40 pointer-events-none scale-95",
                )}
              >
                {isUploading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 -rotate-45" />
                )}
              </Button>
            </div>
          </div>
        )}
      </div>
      </div>

      {/* Property Picker Modal */}
      <ResponsiveDialog open={isPropertyPickerOpen} onOpenChange={setIsPropertyPickerOpen}>
        <ResponsiveDialogContent className="text-right sm:max-w-[420px]" dir="rtl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>انتخاب ملک جهت ارسال در چت</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>

          <div className="space-y-3 py-2">
            <div className="flex gap-2">
              <Input
                placeholder="جستجوی کد یا عنوان ملک..."
                value={propertySearch}
                onChange={(e) => setPropertySearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && void searchProperties()}
              />
              <Button size="sm" onClick={() => void searchProperties()}>
                جستجو
              </Button>
            </div>

            <div className="max-h-72 overflow-y-auto divide-y">
              {loadingProperties ? (
                <div className="py-8 text-center">
                  <Loader2 className="h-5 w-5 animate-spin mx-auto text-muted-foreground" />
                </div>
              ) : properties.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-6">
                  ملکی یافت نشد
                </p>
              ) : (
                properties.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => handleShareProperty(p)}
                    className="flex min-h-14 items-center gap-3 p-2 hover:bg-muted/70 rounded-xl cursor-pointer transition-colors"
                  >
                    <div className="h-12 w-12 rounded-lg bg-muted overflow-hidden shrink-0">
                      {p.images?.[0] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={resolveMediaUrl(p.images[0])}
                          alt={p.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Building2 className="h-6 w-6 m-auto opacity-40 mt-3" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold truncate">{p.title}</p>
                      <p className="text-[11px] text-muted-foreground font-mono">
                        کد: {p.code}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>

      {/* Chat Theme Customization Dialog */}
      <ChatThemeDialog
        open={isThemeDialogOpen}
        onOpenChange={setIsThemeDialogOpen}
      />
    </div>
  );
}
