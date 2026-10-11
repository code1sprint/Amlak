"use client";

import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

const MOBILE_QUERY = "(max-width: 639px)";

function useIsMobile(): boolean {
  const mounted = useMounted();
  const [matches, setMatches] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setMatches(media.matches);
    onChange();
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return mounted ? matches : false;
}

const ResponsiveDialogContext = React.createContext<boolean | null>(null);

function useIsResponsiveMobile() {
  const ctx = React.useContext(ResponsiveDialogContext);
  if (ctx === null) {
    throw new Error(
      "ResponsiveDialog components must be used within <ResponsiveDialog>",
    );
  }
  return ctx;
}

function ResponsiveDialog({
  open,
  onOpenChange,
  children,
}: {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  children?: React.ReactNode;
}) {
  const isMobile = useIsMobile();

  return (
    <ResponsiveDialogContext.Provider value={isMobile}>
      {isMobile ? (
        <Sheet open={open} onOpenChange={onOpenChange}>
          {children}
        </Sheet>
      ) : (
        <Dialog open={open} onOpenChange={onOpenChange}>
          {children}
        </Dialog>
      )}
    </ResponsiveDialogContext.Provider>
  );
}

function ResponsiveDialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: React.ComponentProps<typeof DialogContent> & {
  showCloseButton?: boolean;
}) {
  const isMobile = useIsResponsiveMobile();

  if (isMobile) {
    return (
      <SheetContent
        side="bottom"
        showCloseButton={showCloseButton}
        className={cn(
          "flex max-h-[92dvh] w-full flex-col gap-4 overflow-y-auto overscroll-contain rounded-t-2xl border-t p-4",
          className,
        )}
        {...props}
      >
        <div
          aria-hidden
          className="mx-auto h-1 w-8 shrink-0 rounded-full bg-muted-foreground/30"
        />
        {children}
      </SheetContent>
    );
  }

  return (
    <DialogContent
      showCloseButton={showCloseButton}
      className={className}
      {...props}
    >
      {children}
    </DialogContent>
  );
}

function ResponsiveDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const isMobile = useIsResponsiveMobile();
  if (isMobile) {
    return (
      <SheetHeader
        className={cn("shrink-0 gap-2 p-0 pe-10 text-start", className)}
        {...props}
      />
    );
  }
  return <DialogHeader className={className} {...props} />;
}

function ResponsiveDialogFooter({
  className,
  showCloseButton = false,
  children,
  ...props
}: React.ComponentProps<"div"> & {
  showCloseButton?: boolean;
}) {
  const isMobile = useIsResponsiveMobile();
  if (isMobile) {
    return (
      <SheetFooter
        className={cn(
          "mt-auto shrink-0 flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 sm:flex-row sm:justify-end",
          className,
        )}
        {...props}
      >
        {children}
      </SheetFooter>
    );
  }
  return (
    <DialogFooter
      className={className}
      showCloseButton={showCloseButton}
      {...props}
    >
      {children}
    </DialogFooter>
  );
}

function ResponsiveDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogTitle>) {
  const isMobile = useIsResponsiveMobile();
  return isMobile ? (
    <SheetTitle className={className} {...props} />
  ) : (
    <DialogTitle className={className} {...props} />
  );
}

function ResponsiveDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  const isMobile = useIsResponsiveMobile();
  return isMobile ? (
    <SheetDescription className={className} {...props} />
  ) : (
    <DialogDescription className={className} {...props} />
  );
}

export {
  ResponsiveDialog,
  ResponsiveDialogContent,
  ResponsiveDialogDescription,
  ResponsiveDialogFooter,
  ResponsiveDialogHeader,
  ResponsiveDialogTitle,
};
