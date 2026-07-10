"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"

import { cn } from "@/lib/utils"

/**
 * Switch — a single, reusable toggle used across the whole app.
 *
 * Geometry model (pixel-exact, symmetric):
 *   Track          Thumb        Travel        Inset
 *   ───────────────────────────────────────────────────
 *   44 × 24 (h-6)  20 (size-5)  20px          2px (transparent border)
 *   36 × 20 (h-5)  16 (size-4)  16px (sm)     2px (transparent border)
 *
 * The thumb is vertically centered with `items-center` and travels purely via
 * `transform: translateX()` (never `left`/`right`). Because the track carries a
 * transparent 2px border, the thumb naturally sits with identical 2px insets at
 * BOTH endpoints — no clipping, no overflow, no asymmetric gaps.
 *
 * RTL: the app sets `<html dir="rtl">`. `translateX` is physical (positive =
 * right), so in RTL the ON direction is explicitly mirrored with the `rtl:`
 * variant. The thumb therefore moves left→right in LTR and right→left in RTL,
 * staying mathematically centered at both stops.
 */
function Switch({
  className,
  size = "default",
  ...props
}: SwitchPrimitive.Root.Props & {
  size?: "sm" | "default"
}) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      data-size={size}
      className={cn(
        // --- Layout: keep intrinsic size regardless of parent flex/grid.
        // `shrink-0` + fixed w/h prevent stretching/compression; `items-center`
        // vertically centers the thumb.
        "group peer relative inline-flex shrink-0 cursor-pointer select-none items-center",
        // --- Track: pill shape. `border-2 border-transparent` is what creates
        // the consistent 2px inset on every side (box-sizing is border-box), so
        // the thumb stops flush at both ends without overflowing.
        "rounded-full border-2 border-transparent",
        // --- Sizes. `--switch-travel` = thumb travel distance per size.
        "h-6 w-11 [--switch-travel:1.25rem]",
        "data-[size=sm]:h-5 data-[size=sm]:w-9 data-[size=sm]:[--switch-travel:1rem]",
        // --- Color (color-only transition; geometry is never animated).
        "transition-colors duration-200 outline-none",
        "data-checked:bg-primary data-unchecked:bg-input",
        // --- Focus ring (keyboard accessibility).
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        // --- Disabled.
        "data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          // Circular thumb. `bg-background` in light / `bg-foreground` in dark
          // guarantees contrast against both track states in both themes.
          "pointer-events-none block rounded-full bg-background shadow-sm ring-0 dark:bg-foreground",
          // --- Thumb diameter per size.
          "size-5 group-data-[size=sm]:size-4",
          // --- Travel: transform translateX only, 200ms ease-out.
          "translate-x-0 transition-transform duration-200 ease-out",
          // ON in LTR: move +travel (right). ON in RTL: move -travel (left).
          "group-data-checked:translate-x-[var(--switch-travel)]",
          "rtl:group-data-checked:-translate-x-[var(--switch-travel)]",
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
