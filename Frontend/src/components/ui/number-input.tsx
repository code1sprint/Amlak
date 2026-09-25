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
  /** Display thousand separators while typing (e.g. 1,250,000). */
  thousandSeparator?: boolean;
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

/** Group integer digits by thousands (1,250,000). Keeps an optional decimal. */
export function formatGroupedNumber(raw: string): string {
  if (!raw || raw === "-") return raw;
  const negative = raw.startsWith("-");
  const body = negative ? raw.slice(1) : raw;
  const dot = body.indexOf(".");
  const intPart = dot === -1 ? body : body.slice(0, dot);
  const decPart = dot === -1 ? null : body.slice(dot + 1);
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const result = decPart !== null ? `${grouped}.${decPart}` : grouped;
  return negative ? `-${result}` : result;
}

function countDigitsBefore(value: string, caret: number): number {
  let n = 0;
  const limit = Math.min(Math.max(caret, 0), value.length);
  for (let i = 0; i < limit; i++) {
    if (/\d/.test(value[i]!)) n++;
  }
  return n;
}

function caretAfterDigits(display: string, digitsBefore: number): number {
  let pos = 0;
  let seen = 0;
  while (pos < display.length && seen < digitsBefore) {
    if (/\d/.test(display[pos]!)) seen++;
    pos++;
  }
  return pos;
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
      thousandSeparator = false,
      onKeyDown,
      onChange,
      className,
      value,
      dir,
      ...props
    },
    ref,
  ) {
    const displayValue =
      thousandSeparator && value != null
        ? formatGroupedNumber(
            sanitizeNumericInput(String(value), {
              allowDecimal,
              allowNegative,
            }),
          )
        : value;

    return (
      <Input
        {...props}
        ref={ref}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        autoComplete="off"
        dir={thousandSeparator ? "ltr" : dir}
        {...(value !== undefined ? { value: displayValue } : {})}
        className={cn(thousandSeparator && "text-left", className)}
        onKeyDown={(e) => {
          blockNonNumericKey(e, { allowDecimal, allowNegative });
          onKeyDown?.(e);
        }}
        onChange={(e) => {
          const caret = e.target.selectionStart ?? e.target.value.length;
          const digitsBefore = countDigitsBefore(e.target.value, caret);
          const next = sanitizeNumericInput(e.target.value, {
            allowDecimal,
            allowNegative,
          });
          const display = thousandSeparator
            ? formatGroupedNumber(next)
            : next;
          if (e.target.value !== display) {
            e.target.value = display;
          }
          if (thousandSeparator) {
            const pos = caretAfterDigits(display, digitsBefore);
            e.target.setSelectionRange(pos, pos);
          }
          onChange?.(e);
        }}
      />
    );
  },
);
