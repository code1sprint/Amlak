"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

// ==========================================
// 1. ChatBubble (Root Container)
// ==========================================
const chatBubbleVariant = cva(
  "flex gap-2 max-w-[85%] sm:max-w-[75%] relative group transition-all duration-200",
  {
    variants: {
      variant: {
        sent: "ml-auto mr-0 flex-row",
        received: "mr-auto ml-0 flex-row-reverse",
      },
      layout: {
        default: "items-start",
        ai: "max-w-full w-full items-start",
      },
    },
    defaultVariants: {
      variant: "received",
      layout: "default",
    },
  },
);

export interface ChatBubbleProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof chatBubbleVariant> {}

const ChatBubble = React.forwardRef<HTMLDivElement, ChatBubbleProps>(
  ({ className, variant, layout, children, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="chat-bubble"
      className={cn(chatBubbleVariant({ variant, layout, className }))}
      {...props}
    >
      {children}
    </div>
  ),
);
ChatBubble.displayName = "ChatBubble";

// ==========================================
// 2. ChatBubbleAvatar
// ==========================================
export interface ChatBubbleAvatarProps {
  src?: string;
  fallback?: string;
  className?: string;
}

const ChatBubbleAvatar: React.FC<ChatBubbleAvatarProps> = ({
  src,
  fallback = "هم",
  className,
}) => (
  <Avatar className={cn("h-7 w-7 shrink-0 text-[10px] mt-1 border", className)}>
    <AvatarImage src={src} alt="Avatar" />
    <AvatarFallback>{fallback}</AvatarFallback>
  </Avatar>
);
ChatBubbleAvatar.displayName = "ChatBubbleAvatar";

// ==========================================
// 3. ChatBubbleMessage (Bubble Body)
// ==========================================
const chatBubbleMessageVariants = cva(
  "relative flex flex-col gap-0.5 rounded-2xl px-2 py-1 text-sm shadow-xs transition-colors break-words max-w-full",
  {
    variants: {
      variant: {
        sent: "bg-primary text-primary-foreground rounded-tr-xs",
        received: "bg-card text-card-foreground border rounded-tl-xs",
        destructive:
          "border border-dashed border-muted-foreground/30 bg-muted/50 text-muted-foreground",
      },
      layout: {
        default: "",
        ai: "border-t w-full rounded-none bg-transparent",
      },
    },
    defaultVariants: {
      variant: "received",
      layout: "default",
    },
  },
);

export interface ChatBubbleMessageProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof chatBubbleMessageVariants> {
  isLoading?: boolean;
}

const ChatBubbleMessage = React.forwardRef<
  HTMLDivElement,
  ChatBubbleMessageProps
>(({ className, variant, layout, isLoading = false, children, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="chat-bubble-message"
    className={cn(
      chatBubbleMessageVariants({ variant, layout, className }),
    )}
    {...props}
  >
    {isLoading ? (
      <div className="flex items-center gap-1.5 py-1">
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce" />
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce [animation-delay:0.2s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-current animate-bounce [animation-delay:0.4s]" />
      </div>
    ) : (
      children
    )}
  </div>
));
ChatBubbleMessage.displayName = "ChatBubbleMessage";

// ==========================================
// 4. ChatBubbleTimestamp
// ==========================================
export interface ChatBubbleTimestampProps
  extends React.HTMLAttributes<HTMLDivElement> {
  timestamp: string;
}

const ChatBubbleTimestamp: React.FC<ChatBubbleTimestampProps> = ({
  timestamp,
  className,
  children,
  ...props
}) => (
  <div
    data-slot="chat-bubble-timestamp"
    className={cn(
      "flex items-center justify-end gap-1 text-[10px] mt-0 font-mono select-none opacity-80",
      className,
    )}
    {...props}
  >
    <span>{timestamp}</span>
    {children}
  </div>
);
ChatBubbleTimestamp.displayName = "ChatBubbleTimestamp";

// ==========================================
// 5. ChatBubbleAction & ActionWrapper
// ==========================================
export interface ChatBubbleActionProps extends React.ComponentProps<typeof Button> {
  icon: React.ReactNode;
}

const ChatBubbleAction: React.FC<ChatBubbleActionProps> = ({
  icon,
  className,
  variant = "ghost",
  size = "icon",
  ...props
}) => (
  <Button
    variant={variant}
    size={size}
    className={cn("h-6 w-6 rounded-lg text-muted-foreground hover:text-foreground", className)}
    {...props}
  >
    {icon}
  </Button>
);
ChatBubbleAction.displayName = "ChatBubbleAction";

const ChatBubbleActionWrapper = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, children, ...props }, ref) => (
  <div
    ref={ref}
    data-slot="chat-bubble-action-wrapper"
    className={cn(
      "absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-0.5",
      className,
    )}
    {...props}
  >
    {children}
  </div>
));
ChatBubbleActionWrapper.displayName = "ChatBubbleActionWrapper";

export {
  ChatBubble,
  ChatBubbleAvatar,
  ChatBubbleMessage,
  ChatBubbleTimestamp,
  ChatBubbleAction,
  ChatBubbleActionWrapper,
};
