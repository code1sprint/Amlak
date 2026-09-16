"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { toLatinDigits } from "@/utils/phone";
import { cn } from "@/lib/utils";

export type NumberInputProps = Omit<
  React.ComponentProps<"input">,
  "type" | "inputMode" | "onChange"
> & {
  /** Allow a single decimal point (area, density, etc.). */
  allowDecimal?: boolean;
  /** Allow a leading minus (e.g. basement floor). */
  allowNegative?: boolean;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
};

const NAV_KEYS = new Set([
  "Backspace",
  "Delete",
  "Tab",
  "Escape",
  "Enter",
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
]);

/** Keep only digits (and optional decimal / leading minus). Supports Persian digits. */
export function sanitizeNumericInput(
  raw: string,
  options?: { allowDecimal?: boolean; allowNegative?: boolean },
): string {
  const allowDecimal = options?.allowDecimal ?? false;
  const allowNegative = options?.allowNegative ?? false;
  let s = toLatinDigits(raw);

  let negative = false;
  if (allowNegative && s.startsWith("-")) {
    negative = true;
  }
  s = s.replace(/[^\d.]/g, "");

  if (!allowDecimal) {
    s = s.replace(/\./g, "");
  } else {
    const firstDot = s.indexOf(".");
    if (firstDot !== -1) {
      s =
        s.slice(0, firstDot + 1) +
        s.slice(firstDot + 1).replace(/\./g, "");
    }
  }

  if (negative) s = `-${s}`;
  return s;
}

function isDigitKey(key: string): boolean {
  return /^[0-9۰-۹٠-٩]$/.test(key);
}

/** Block e/E/+/letters and inappropriate −/. for number fields. */
export function blockNonNumericKey(
  e: React.KeyboardEvent<HTMLInputElement>,
  options?: { allowDecimal?: boolean; allowNegative?: boolean },
) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (NAV_KEYS.has(e.key)) return;
  if (isDigitKey(e.key)) return;

  const allowDecimal = options?.allowDecimal ?? false;
  const allowNegative = options?.allowNegative ?? false;
  const value = e.currentTarget.value;
  const selectionStart = e.currentTarget.selectionStart ?? 0;

  if (allowDecimal && (e.key === "." || e.key === "٫")) {
    if (value.includes(".")) e.preventDefault();
    return;
  }

  if (allowNegative && e.key === "-" && selectionStart === 0 && !value.includes("-")) {
    return;
  }

  // Always block scientific notation and plus.
  e.preventDefault();
}

/**
 * Digits-only text input for CRM forms. Use instead of `type="number"` so
 * browsers cannot insert e/E/+. Works with react-hook-form `register()`.
 */
export const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  function NumberInput(
    {
      allowDecimal = false,
      allowNegative = false,
      onKeyDown,
      onChange,
      className,
      ...props
    },
    ref,
  ) {
    return (
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        autoComplete="off"
        className={cn(className)}
        onKeyDown={(e) => {
          blockNonNumericKey(e, { allowDecimal, allowNegative });
          onKeyDown?.(e);
        }}
        onChange={(e) => {
          const next = sanitizeNumericInput(e.target.value, {
            allowDecimal,
            allowNegative,
          });
          if (e.target.value !== next) {
            e.target.value = next;
          }
          onChange?.(e);
        }}
      />
    );
  },
);
