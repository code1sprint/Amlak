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
  /** Show the integer part in groups of three (e.g. 12,500,000). The change event still carries digits only. */
  groupThousands?: boolean;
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

/** Group the integer part in threes. `raw` is already sanitized. */
export function formatGroupedDigits(raw: string): string {
  if (!raw) return "";
  const negative = raw.startsWith("-");
  let body = negative ? raw.slice(1) : raw;
  const dot = body.indexOf(".");
  let frac = "";
  if (dot !== -1) {
    frac = body.slice(dot);
    body = body.slice(0, dot);
  }
  const grouped = body.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const out = `${grouped}${frac}`;
  return negative ? `-${out}` : out;
}

function digitsBeforeCaret(value: string, caret: number): number {
  return toLatinDigits(value.slice(0, caret)).replace(/\D/g, "").length;
}

function caretForDigitCount(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (/\d/.test(formatted[i])) {
      seen += 1;
      if (seen === digitCount) return i + 1;
    }
  }
  return formatted.length;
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
      groupThousands = false,
      onKeyDown,
      onChange,
      className,
      value,
      ...props
    },
    ref,
  ) {
    const localRef = React.useRef<HTMLInputElement>(null);
    const digitCaret = React.useRef<number | null>(null);
    const opts = { allowDecimal, allowNegative };
    const controlled = value !== undefined;
    const shownValue =
      groupThousands && value != null
        ? formatGroupedDigits(sanitizeNumericInput(String(value), opts))
        : value;

    const setRefs = (node: HTMLInputElement | null) => {
      localRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    };

    React.useLayoutEffect(() => {
      if (!groupThousands || digitCaret.current == null) return;
      const el = localRef.current;
      const want = digitCaret.current;
      digitCaret.current = null;
      if (!el || document.activeElement !== el) return;
      const pos = caretForDigitCount(el.value, want);
      el.setSelectionRange(pos, pos);
    }, [groupThousands, shownValue]);

    return (
      <Input
        {...props}
        ref={setRefs}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        autoComplete="off"
        className={cn(className)}
        {...(controlled ? { value: shownValue } : {})}
        onKeyDown={(e) => {
          blockNonNumericKey(e, opts);
          onKeyDown?.(e);
        }}
        onChange={(e) => {
          const el = e.currentTarget;
          const caret = el.selectionStart ?? el.value.length;
          const before = digitsBeforeCaret(el.value, caret);
          const digits = sanitizeNumericInput(el.value, opts);
          el.value = digits;
          onChange?.(e);
          if (!groupThousands) return;
          el.value = formatGroupedDigits(digits);
          if (controlled) {
            digitCaret.current = before;
          } else {
            const pos = caretForDigitCount(el.value, before);
            el.setSelectionRange(pos, pos);
          }
        }}
      />
    );
  },
);
