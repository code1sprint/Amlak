"use client";

import * as React from "react";
import {
  Hash,
  Search,
  Plus,
  MessageSquarePlus,
  FolderPlus,
  Settings2,
  Users,
  Bell,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
} from "@/components/shared/responsive-dialog";
import { useChatStore } from "@/store/chat-store";
import { useUserStore } from "@/store/user-store";
import { startDirectChat } from "@/services/chat-service";
import { resolveMediaUrl } from "@/utils/media";
import { UserRole } from "@/types";
import { USER_ROLE_LABELS } from "@/constants";
import { ChannelIcon } from "@/components/chat/channel-icon";
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
} from "@/lib/chat-notifications";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface ConversationListProps {
  onSelectConversation?: () => void;
}

export function ConversationList({ onSelectConversation }: ConversationListProps) {
  const currentUser = useUserStore((s) => s.currentUser);
  const conversations = useChatStore((s) => s.conversations);
  const activeConversationId = useChatStore((s) => s.activeConversationId);
  const setActiveConversationId = useChatStore((s) => s.setActiveConversationId);
  const setChannelDialogOpen = useChatStore((s) => s.setChannelDialogOpen);
  const colleagues = useChatStore((s) => s.colleagues);
  const fetchConversations = useChatStore((s) => s.fetchConversations);

  const [activeTab, setActiveTab] = React.useState<"all" | "channels" | "direct">("all");
  const [search, setSearch] = React.useState("");
  const [isColleaguePickerOpen, setIsColleaguePickerOpen] = React.useState(false);
  const [notifPermission, setNotifPermission] = React.useState<string>("granted");

  React.useEffect(() => {
    setNotifPermission(getNotificationPermissionStatus());
  }, []);

  const handleEnableNotifications = async () => {
    const status = getNotificationPermissionStatus();
    if (status === "denied") {
      toast.info(
        "دسترسی اعلان‌ها در مرورگر مسدود است. لطفاً از طریق آیکون قفل یا تنظیمات کنار آدرس مرورگر آن را مجاز کنید.",
      );
      return;
    }
    const granted = await requestNotificationPermission();
    if (granted) {
      setNotifPermission("granted");
      toast.success("اعلان‌های مرورگر برای پیام‌های چت با موفقیت فعال شد");
    } else {
      setNotifPermission(getNotificationPermissionStatus());
    }
  };

  const isSeniorAdmin =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.MANAGER;

  const filteredConversations = React.useMemo(() => {
    return conversations.filter((c) => {
      if (activeTab === "channels" && c.type !== "CHANNEL") return false;
      if (activeTab === "direct" && c.type !== "DIRECT") return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          (c.topic && c.topic.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [conversations, activeTab, search]);

  const handleStartDirect = async (targetUserId: string) => {
    try {
      const conv = await startDirectChat(targetUserId);
      await fetchConversations();
      setActiveConversationId(conv.id);
      setIsColleaguePickerOpen(false);
      onSelectConversation?.();
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col h-full w-full bg-card border-l overflow-hidden select-none">
      {/* Search & Actions Header */}
      <div className="p-3 border-b flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="absolute right-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="جستجوی گفتگو یا همکار..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pr-8 h-9 text-xs rounded-xl"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button size="icon" variant="outline" className="h-9 w-9 shrink-0 rounded-xl">
                <Plus className="h-4 w-4" />
              </Button>
            }
          />
          <DropdownMenuContent align="start" className="text-right w-44" dir="rtl">
            <DropdownMenuItem
              onClick={() => setIsColleaguePickerOpen(true)}
              className="gap-2 cursor-pointer text-xs"
            >
              <MessageSquarePlus className="h-4 w-4 text-primary" />
              <span>چت خصوصی جدید</span>
            </DropdownMenuItem>

            {isSeniorAdmin && (
              <DropdownMenuItem
                onClick={() => setChannelDialogOpen(true, null)}
                className="gap-2 cursor-pointer text-xs"
              >
                <FolderPlus className="h-4 w-4 text-amber-500" />
                <span>کانال موضوعی جدید</span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 px-3 py-1.5 border-b bg-muted/40 text-xs font-medium">
        <button
          onClick={() => setActiveTab("all")}
          className={cn(
            "flex-1 py-1 rounded-lg transition-colors text-center",
            activeTab === "all"
              ? "bg-background shadow-xs text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          همه
        </button>
        <button
          onClick={() => setActiveTab("channels")}
          className={cn(
            "flex-1 py-1 rounded-lg transition-colors text-center",
            activeTab === "channels"
              ? "bg-background shadow-xs text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          کانال‌ها
        </button>
        <button
          onClick={() => setActiveTab("direct")}
          className={cn(
            "flex-1 py-1 rounded-lg transition-colors text-center",
            activeTab === "direct"
              ? "bg-background shadow-xs text-foreground font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          پیام‌های خصوصی
        </button>
      </div>

      {/* Notification Permission Prompt if not granted */}
      {notifPermission !== "granted" && notifPermission !== "unsupported" && (
        <div className="mx-2.5 my-2 p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between gap-2 text-xs animate-in fade-in">
          <div className="flex items-center gap-1.5 min-w-0">
            <Bell className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="text-[11px] text-amber-900 dark:text-amber-200 truncate">
              {notifPermission === "denied"
                ? "اعلان مرورگر مسدود است"
                : "دریافت اعلان پیام در مرورگر"}
            </span>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleEnableNotifications}
            className="h-6 px-2 text-[10px] rounded-lg shrink-0 border-amber-500/30 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10"
          >
            {notifPermission === "denied" ? "راهنما" : "فعال‌سازی"}
          </Button>
        </div>
      )}

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto divide-y divide-border/50 overscroll-contain">
        {filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 text-center text-muted-foreground">
            <Users className="h-8 w-8 mb-2 opacity-30" />
            <p className="text-xs">گفتگویی یافت نشد</p>
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const isActive = activeConversationId === conv.id;
            const isChannel = conv.type === "CHANNEL";

            return (
              <div
                key={conv.id}
                onClick={() => {
                  setActiveConversationId(conv.id);
                  onSelectConversation?.();
                }}
                className={cn(
                  "group flex items-center gap-3 p-3 cursor-pointer transition-colors hover:bg-muted/60 relative",
                  isActive && "bg-muted font-medium",
                )}
              >
                {/* Avatar or Channel Icon */}
                <div className="relative shrink-0">
                  {isChannel ? (
                    <div className="h-10 w-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center font-bold">
                      <ChannelIcon iconId={conv.icon} className="h-5 w-5" />
                    </div>
                  ) : (
                    <>
                      <Avatar className="h-10 w-10 rounded-2xl border">
                        <AvatarImage
                          src={resolveMediaUrl(conv.targetUser?.avatar || "")}
                        />
                        <AvatarFallback className="rounded-2xl text-xs">
                          {conv.title.slice(0, 2)}
                        </AvatarFallback>
                      </Avatar>
                      {conv.targetUser?.isOnline && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-background" />
                      )}
                    </>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold truncate max-w-[140px]">
                      {conv.title}
                    </span>
                    {conv.lastMessage && (
                      <span className="text-[10px] text-muted-foreground font-mono">
                        {new Intl.DateTimeFormat("fa-IR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(new Date(conv.lastMessage.createdAt))}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] text-muted-foreground truncate">
                      {conv.lastMessage
                        ? conv.lastMessage.type === "VOICE"
                          ? "🎙️ پیام صوتی"
                          : conv.lastMessage.type === "IMAGE"
                            ? "📷 تصویر"
                            : conv.lastMessage.type === "PROPERTY_CARD"
                              ? "🏢 کارت ملک"
                              : conv.lastMessage.type === "FILE"
                                ? "📁 فایل پیوست"
                                : conv.lastMessage.content
                        : conv.topic || "شروع گفتگو..."}
                    </p>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {conv.unreadCount > 0 && (
                        <Badge
                          variant="destructive"
                          className="h-4.5 px-1.5 text-[10px] rounded-full min-w-4 flex items-center justify-center"
                        >
                          {conv.unreadCount}
                        </Badge>
                      )}

                      {isChannel && isSeniorAdmin && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setChannelDialogOpen(true, conv);
                          }}
                          className="opacity-70 sm:opacity-0 group-hover:opacity-100 hover:text-primary transition-opacity p-1 rounded-md hover:bg-muted/80"
                          title="ویرایش کانال"
                        >
                          <Settings2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Colleague Picker Responsive Dialog / Mobile Drawer */}
      <ResponsiveDialog open={isColleaguePickerOpen} onOpenChange={setIsColleaguePickerOpen}>
        <ResponsiveDialogContent className="sm:max-w-[380px] text-right" dir="rtl">
          <ResponsiveDialogHeader>
            <ResponsiveDialogTitle>شروع چت با همکار</ResponsiveDialogTitle>
          </ResponsiveDialogHeader>

          <div className="max-h-[70dvh] sm:max-h-72 overflow-y-auto divide-y py-2 px-1">
            {colleagues.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                همکاری یافت نشد
              </p>
            ) : (
              colleagues.map((u) => (
                <div
                  key={u.id}
                  onClick={() => handleStartDirect(u.id)}
                  className="flex items-center gap-3 p-2.5 hover:bg-muted/70 rounded-xl cursor-pointer transition-colors"
                >
                  <div className="relative">
                    <Avatar className="h-9 w-9">
                      <AvatarImage src={resolveMediaUrl(u.avatar || "")} />
                      <AvatarFallback>{u.fullName.slice(0, 2)}</AvatarFallback>
                    </Avatar>
                    {u.isOnline && (
                      <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-background" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold">{u.fullName}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {USER_ROLE_LABELS[u.role as UserRole] || u.role}
                    </p>
                  </div>
                  {u.isOnline && (
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                      آنلاین
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </ResponsiveDialogContent>
      </ResponsiveDialog>
    </div>
  );
}
