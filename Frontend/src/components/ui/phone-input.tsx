"use client";

import * as React from "react";

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  formatIranMobileForDisplay,
  sanitizePhoneInput,
  toPersianDigits,
} from "@/utils/phone";

type PhoneInputProps = Omit<
  React.ComponentProps<"input">,
  "value" | "onChange" | "type"
> & {
  value?: string;
  onChange?: (value: string) => void;
};

/**
 * Phone field that shows Persian digits while typing.
 * RHF value is stored as Latin/sanitized digits for validation & API.
 */
export function PhoneInput({
  value = "",
  onChange,
  className,
  ...rest
}: PhoneInputProps) {
  const display = value
    ? formatIranMobileForDisplay(value) ||
      toPersianDigits(sanitizePhoneInput(value))
    : "";

  return (
    <Input
      {...rest}
      type="tel"
      inputMode="tel"
      dir="rtl"
      className={cn("text-right", className)}
      value={display}
      onChange={(e) => {
        onChange?.(sanitizePhoneInput(e.target.value));
      }}
    />
  );
}
