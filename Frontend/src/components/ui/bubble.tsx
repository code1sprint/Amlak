"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const bubbleVariants = cva(
  "group/bubble relative flex flex-col gap-0.5 rounded-2xl px-2 py-1 text-sm shadow-xs transition-colors break-words max-w-full [&:has([data-slot=bubble-reactions])]:pb-5 [&:has([data-slot=bubble-reactions])]:mb-3.5 [&:has([data-slot=bubble-reactions])]:min-w-[4.5rem]",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        sent: "bg-primary text-primary-foreground rounded-tr-xs",
        received: "bg-card text-card-foreground border rounded-tl-xs",
        secondary: "bg-secondary text-secondary-foreground",
        muted: "bg-muted/70 text-muted-foreground",
        outline: "border bg-card text-card-foreground",
        ghost: "bg-transparent text-foreground p-0 shadow-none",
        destructive:
          "border border-dashed border-muted-foreground/30 bg-muted/50 text-muted-foreground",
      },
      align: {
        start: "self-start rounded-tl-xs",
        end: "self-end rounded-tr-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      align: "start",
    },
  },
);

export interface BubbleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bubbleVariants> {}

const Bubble = React.forwardRef<HTMLDivElement, BubbleProps>(
  ({ className, variant, align, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="bubble"
      className={cn(bubbleVariants({ variant, align }), className)}
      {...props}
    />
  ),
);
Bubble.displayName = "Bubble";

function BubbleContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="bubble-content"
      className={cn("flex flex-col gap-0.5 min-w-0 break-words", className)}
      {...props}
    />
  );
}

const bubbleReactionsVariants = cva(
  "absolute z-10 flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs shadow-2xs backdrop-blur-xs select-none border bg-background border-border",
  {
    variants: {
      placement: {
        attached: "-bottom-2.5",
        below: "relative mt-1",
      },
      align: {
        start: "start-2",
        end: "end-2",
      },
    },
    defaultVariants: {
      placement: "attached",
      align: "start",
    },
  },
);

export interface BubbleReactionsProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof bubbleReactionsVariants> {}

function BubbleReactions({
  className,
  placement,
  align,
  ...props
}: BubbleReactionsProps) {
  return (
    <div
      data-slot="bubble-reactions"
      className={cn(bubbleReactionsVariants({ placement, align }), className)}
      {...props}
    />
  );
}

function BubbleGroup({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      data-slot="bubble-group"
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  );
}

export function BubbleDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-8 py-12">
      <Bubble align="end">
        <BubbleContent>Hey there! what&apos;s up?</BubbleContent>
      </Bubble>
      <BubbleGroup>
        <Bubble variant="muted">
          <BubbleContent>Hey! Want to see chat bubbles?</BubbleContent>
        </Bubble>
        <Bubble variant="muted">
          <BubbleContent>
            I can group messages, switch sides, and keep the whole thread easy
            to scan.
          </BubbleContent>
          <BubbleReactions role="img" aria-label="Reaction: thumbs up">
            <span>👍</span>
          </BubbleReactions>
        </Bubble>
      </BubbleGroup>
      <Bubble align="end">
        <BubbleContent>Sure. Hit me with your best demo.</BubbleContent>
      </Bubble>
      <Bubble variant="muted">
        <BubbleContent>
          Yes. You are reading a demo that is demoing itself. Very meta. Very
          on-brand.
        </BubbleContent>
        <BubbleReactions
          role="img"
          aria-label="Reactions: thumbs up, fire, eyes, and 2 more"
        >
          <span>👍</span>
          <span>🔥</span>
          <span>👀</span>
          <span>+2</span>
        </BubbleReactions>
      </Bubble>
    </div>
  );
}

export {
  Bubble,
  BubbleContent,
  BubbleReactions,
  BubbleGroup,
  bubbleVariants,
  bubbleReactionsVariants,
};
