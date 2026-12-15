"use client";

import * as React from "react";
import { KeyboardIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useUIStore } from "@/store/ui-store";

export function ShortcutsButton() {
  const toggleShortcutsModalOpen = useUIStore(
    (s) => s.toggleShortcutsModalOpen,
  );

  return (
    <TooltipProvider delay={100}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-foreground/80 hover:text-foreground"
              aria-label="کلیدهای میانبر (؟)"
              onClick={toggleShortcutsModalOpen}
            >
              <KeyboardIcon className="size-4" />
            </Button>
          }
        />
        <TooltipContent side="bottom" sideOffset={8} align="center">
          <span>کلیدهای میانبر</span>
          <kbd className="ms-1.5 px-1.5 py-0.5 text-[10px] font-mono rounded bg-background/15 text-background border border-background/25">
            ?
          </kbd>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
