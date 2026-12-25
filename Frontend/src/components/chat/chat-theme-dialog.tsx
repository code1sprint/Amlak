"use client";

import * as React from "react";
import { Check, Palette, RotateCcw, Sparkles } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
  DrawerFooter,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { useChatStore } from "@/store/chat-store";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  CHAT_THEMES,
  ChatThemeId,
  DEFAULT_CHAT_THEME_ID,
  DEFAULT_DOODLE_OPACITY,
  getChatTheme,
  type ChatTheme,
} from "@/constants/chat-themes";
import { ChatDoodleWallpaper } from "@/components/chat/chat-doodle-wallpaper";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

interface ChatThemeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ThemeControlsProps {
  selectedThemeId: ChatThemeId;
  localOpacity: number;
  isDark: boolean;
  activePreviewTheme: ChatTheme;
  onSelectTheme: (id: ChatThemeId) => void;
  onOpacityChange: (val: number) => void;
}

function ThemeControlsBody({
  selectedThemeId,
  localOpacity,
  isDark,
  activePreviewTheme,
  onSelectTheme,
  onOpacityChange,
}: ThemeControlsProps) {
  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Live Chat Mockup Preview */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          پیش‌نمایش زنده در صفحه گفتگو
        </label>
        <div
          className="relative rounded-2xl border p-3.5 sm:p-4 overflow-hidden min-h-[160px] sm:min-h-[185px] flex flex-col justify-between shadow-xs transition-colors duration-300"
          style={{
            backgroundColor: isDark
              ? activePreviewTheme.bgDark
              : activePreviewTheme.bgLight,
          }}
        >
          {/* Architectural Doodle Pattern Overlay */}
          <ChatDoodleWallpaper
            theme={activePreviewTheme}
            opacity={localOpacity}
          />

          {/* Sample Received Message (Left side in RTL) */}
          <div className="relative z-10 flex items-start gap-2 max-w-[85%] self-start">
            <div className="h-6 w-6 rounded-full bg-primary/15 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 border mt-0.5">
              هم
            </div>
            <div className="bg-card text-card-foreground border rounded-2xl rounded-tl-xs px-2.5 py-1.5 text-xs shadow-2xs space-y-0.5">
              <span className="text-[10px] font-bold text-primary block">
                مشاور ارشد
              </span>
              <p className="text-[11px] leading-snug">
                قرارداد واحد پنت‌هاوس فرشته آماده بررسی نهایی شد 🏢
              </p>
              <span className="text-[9px] text-muted-foreground block text-left">
                ۱۰:۱۵
              </span>
            </div>
          </div>

          {/* Sample Sent Message (Right side in RTL) */}
          <div className="relative z-10 max-w-[85%] self-end">
            <div
              className="rounded-2xl rounded-tr-xs px-2.5 py-1.5 text-xs shadow-2xs transition-colors space-y-0.5"
              style={{
                backgroundColor: activePreviewTheme.sentBubbleBg,
                color: activePreviewTheme.sentBubbleFg,
              }}
            >
              <p className="text-[11px] leading-snug">
                عالیه، با خریدار هماهنگ کردم و ساعت ۴ در دفتر حاضر هستند.
              </p>
              <div className="flex items-center justify-end gap-1 text-[9px] opacity-80 font-mono">
                <span>۱۰:۱۶</span>
                <span>✓✓</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Theme Selection Grid */}
      <div className="space-y-2">
        <label className="text-xs font-semibold text-muted-foreground block">
          انتخاب پالت رنگی (۶ تم حرفه‌ای)
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {(Object.keys(CHAT_THEMES) as ChatThemeId[]).map((themeKey) => {
            const item = CHAT_THEMES[themeKey];
            const isSelected = selectedThemeId === themeKey;
            return (
              <button
                key={themeKey}
                type="button"
                onClick={() => onSelectTheme(themeKey)}
                className={cn(
                  "flex items-center justify-between p-2.5 sm:p-3 rounded-xl border text-right transition-all cursor-pointer relative group",
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary shadow-xs"
                    : "hover:bg-muted/60 border-border",
                )}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  {/* Color Orb Preview */}
                  <div className="relative h-7 w-7 sm:h-8 sm:w-8 rounded-full overflow-hidden shrink-0 border shadow-xs flex items-center justify-center">
                    <div
                      className="absolute inset-0"
                      style={{ backgroundColor: item.previewPrimary }}
                    />
                    <div
                      className="absolute bottom-0 right-0 h-3.5 w-3.5 sm:h-4 sm:w-4 rounded-tl-full"
                      style={{ backgroundColor: item.previewSecondary }}
                    />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold truncate">
                        {item.name}
                      </span>
                      <span className="text-[10px] text-muted-foreground font-mono hidden sm:inline">
                        ({item.englishName})
                      </span>
                    </div>
                    <p className="text-[10px] text-muted-foreground truncate max-w-[190px] sm:max-w-none">
                      {item.tagline}
                    </p>
                  </div>
                </div>

                {isSelected && (
                  <div className="h-5 w-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center shrink-0">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Doodle Opacity Slider */}
      <div className="space-y-2 bg-muted/40 p-3 sm:p-3.5 rounded-xl border">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-foreground">
            شفافیت طرح معماری پس‌زمینه (Blueprint Doodle)
          </span>
          <span className="font-mono text-muted-foreground font-bold dir-ltr">
            {localOpacity}٪
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="20"
          step="1"
          value={localOpacity}
          onChange={(e) => onOpacityChange(Number(e.target.value))}
          className="w-full h-1.5 bg-muted-foreground/20 rounded-lg appearance-none cursor-pointer accent-primary"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>خاموش (ساده)</span>
          <span>پیش‌فرض (۶٪)</span>
          <span>واضح‌تر (۲۰٪)</span>
        </div>
      </div>
    </div>
  );
}

export function ChatThemeDialog({ open, onOpenChange }: ChatThemeDialogProps) {
  const isMobile = useIsMobile();
  const chatThemeId = useChatStore((s) => s.chatThemeId);
  const doodleOpacity = useChatStore((s) => s.doodleOpacity);
  const setChatThemeId = useChatStore((s) => s.setChatThemeId);
  const setDoodleOpacity = useChatStore((s) => s.setDoodleOpacity);

  const { resolvedTheme, forcedTheme } = useTheme();
  const isDark = (forcedTheme ?? resolvedTheme) === "dark";

  // Local selection for preview
  const [selectedThemeId, setSelectedThemeId] = React.useState<ChatThemeId>(
    chatThemeId || DEFAULT_CHAT_THEME_ID,
  );
  const [localOpacity, setLocalOpacity] = React.useState<number>(
    doodleOpacity ?? DEFAULT_DOODLE_OPACITY,
  );

  React.useEffect(() => {
    if (open) {
      setSelectedThemeId(chatThemeId || DEFAULT_CHAT_THEME_ID);
      setLocalOpacity(doodleOpacity ?? DEFAULT_DOODLE_OPACITY);
    }
  }, [open, chatThemeId, doodleOpacity]);

  const activePreviewTheme = getChatTheme(selectedThemeId);

  const handleSelectTheme = (id: ChatThemeId) => {
    setSelectedThemeId(id);
    setChatThemeId(id);
  };

  const handleOpacityChange = (val: number) => {
    setLocalOpacity(val);
    setDoodleOpacity(val);
  };

  const handleReset = () => {
    handleSelectTheme(DEFAULT_CHAT_THEME_ID);
    handleOpacityChange(DEFAULT_DOODLE_OPACITY);
  };

  // Mobile Bottom Sheet Drawer
  if (isMobile) {
    return (
      <Drawer
        open={open}
        onOpenChange={onOpenChange}
        showSwipeHandle
        swipeDirection="down"
      >
        <DrawerContent
          className="p-0 gap-0 text-right max-h-[88dvh] flex flex-col overflow-hidden"
          dir="rtl"
        >
          <DrawerHeader className="shrink-0 p-4 border-b text-right flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Palette className="h-4 w-4" />
              </div>
              <div>
                <DrawerTitle className="text-sm font-bold">
                  تم و پس‌زمینه چت
                </DrawerTitle>
                <DrawerDescription className="text-[11px] text-muted-foreground">
                  رنگ حباب‌ها و طرح گرافیکی گفتگو را انتخاب کنید
                </DrawerDescription>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="px-2 text-xs text-muted-foreground hover:text-foreground shrink-0 md:h-7"
              title="بازنشانی به حالت پیش‌فرض"
            >
              <RotateCcw className="h-3 w-3 mr-1" />
              <span>پیش‌فرض</span>
            </Button>
          </DrawerHeader>

          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4 overscroll-contain">
            <ThemeControlsBody
              selectedThemeId={selectedThemeId}
              localOpacity={localOpacity}
              isDark={isDark}
              activePreviewTheme={activePreviewTheme}
              onSelectTheme={handleSelectTheme}
              onOpacityChange={handleOpacityChange}
            />
          </div>

          <DrawerFooter className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t bg-muted/20">
            <Button
              type="button"
              onClick={() => onOpenChange(false)}
              className="w-full rounded-xl text-sm md:h-9 md:text-xs"
            >
              تایید و بستن
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    );
  }

  // Desktop Dialog
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-2xl md:max-w-3xl p-0 gap-0 overflow-hidden text-right flex flex-col max-h-[85vh] h-auto"
        dir="rtl"
      >
        <DialogHeader className="shrink-0 p-4 sm:p-5 border-b text-right">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-9 w-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Palette className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold">
                  شخصی‌سازی تم و پس‌زمینه چت
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  رنگ حباب‌ها و طرح گرافیکی معماری صفحه گفتگو را متناسب با سلیقه خود تغییر دهید.
                </DialogDescription>
              </div>
            </div>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
              title="بازنشانی به حالت پیش‌فرض"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">پیش‌فرض</span>
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 overscroll-contain">
          <ThemeControlsBody
            selectedThemeId={selectedThemeId}
            localOpacity={localOpacity}
            isDark={isDark}
            activePreviewTheme={activePreviewTheme}
            onSelectTheme={handleSelectTheme}
            onOpacityChange={handleOpacityChange}
          />
        </div>

        <div className="shrink-0 p-3 sm:p-4 border-t bg-muted/20 flex items-center justify-end">
          <Button
            type="button"
            onClick={() => onOpenChange(false)}
            className="h-8 px-4 text-xs rounded-xl"
          >
            تایید و بستن
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
