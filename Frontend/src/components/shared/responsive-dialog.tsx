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
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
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
        <Drawer
          open={open}
          onOpenChange={onOpenChange}
          showSwipeHandle={true}
          swipeDirection="down"
        >
          {children}
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={onOpenChange}>
          {children}
        </Dialog>
      )}
    </ResponsiveDialogContext.Provider>
  );
}

type ResponsiveDialogContentProps = Omit<
  React.ComponentProps<typeof DialogContent>,
  "render"
> & {
  showCloseButton?: boolean;
};

function ResponsiveDialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: ResponsiveDialogContentProps) {
  const isMobile = useIsResponsiveMobile();

  if (isMobile) {
    return (
      <DrawerContent
        showCloseButton={showCloseButton}
        className={cn(
          "max-h-[92dvh] w-full rounded-t-[26px] border-t p-4 data-[swipe-axis=y]:[--drawer-content-max-height:92dvh]",
          className,
        )}
        {...(props as React.ComponentProps<typeof DrawerContent>)}
      >
        {children}
      </DrawerContent>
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
      <DrawerHeader
        className={cn(
          "shrink-0 gap-1.5 px-3 pt-1.5 pb-3.5 mb-3.5 pe-12 text-right border-b border-border/60 group-data-[swipe-axis=y]/drawer-popup:text-right",
          className,
        )}
        {...props}
      />
    );
  }
  return (
    <DialogHeader
      className={cn(
        "text-right pb-3.5 mb-3.5 border-b border-border/60",
        className,
      )}
      {...props}
    />
  );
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
      <DrawerFooter
        className={cn(
          "mt-auto shrink-0 flex-col-reverse gap-2 rounded-b-xl border-t bg-muted/50 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] [&>button]:w-full sm:flex-row sm:justify-end sm:[&>button]:w-auto",
          className,
        )}
        {...props}
      >
        {children}
      </DrawerFooter>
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
    <DrawerTitle className={cn("text-right", className)} {...props} />
  ) : (
    <DialogTitle className={cn("text-right", className)} {...props} />
  );
}

function ResponsiveDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogDescription>) {
  const isMobile = useIsResponsiveMobile();
  return isMobile ? (
    <DrawerDescription className={cn("text-right", className)} {...props} />
  ) : (
    <DialogDescription className={cn("text-right", className)} {...props} />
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
