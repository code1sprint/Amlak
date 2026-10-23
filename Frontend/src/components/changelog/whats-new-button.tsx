"use client";

import * as React from "react";
import { SparklesIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useChangelog } from "@/hooks/use-changelog";
import { WhatsNewModal } from "./whats-new-modal";

export function WhatsNewButton() {
  const {
    mounted,
    isOpen,
    setIsOpen,
    hasUnread,
    markAsRead,
    releases,
  } = useChangelog();

  if (!mounted) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        disabled
        aria-label="آخرین تغییرات"
      >
        <SparklesIcon className="size-4 opacity-50" />
      </Button>
    );
  }

  return (
    <>
      <TooltipProvider delay={100}>
        <Tooltip>
          <TooltipTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="relative"
                aria-label="آخرین تغییرات و امکانات جدید"
                title="آخرین تغییرات و امکانات جدید"
                onClick={() => setIsOpen(true)}
              >
                <SparklesIcon className="size-4 text-foreground/80 hover:text-foreground transition-colors" />

                {/* Unread indicator */}
                {hasUnread && (
                  <span className="absolute top-1.5 end-1.5 flex size-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-primary" />
                  </span>
                )}
              </Button>
            }
          />
          <TooltipContent side="bottom" sideOffset={8} align="center">
            <span>آخرین تغییرات و امکانات جدید</span>
            {hasUnread && (
              <span className="ms-1 font-bold text-amber-300 dark:text-amber-400">
                (جدید)
              </span>
            )}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <WhatsNewModal
        open={isOpen}
        onOpenChange={setIsOpen}
        releases={releases}
        onAcknowledge={markAsRead}
      />
    </>
  );
}
