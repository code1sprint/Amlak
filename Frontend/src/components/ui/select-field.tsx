"use client"

/**
 * AMLAK CRM — SelectField
 * -----------------------
 * A thin wrapper around the shadcn/ui `<Select />` (Base UI) that accepts a
 * plain `options` array and maps the selected value back to its label for the
 * trigger. This keeps call-sites that previously used native `<select>` boxes
 * short and consistent across the app.
 */

import * as React from "react"

import { cn } from "@/lib/utils"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

export interface SelectOption {
  value: string
  label: React.ReactNode
  disabled?: boolean
}

export interface SelectFieldProps {
  value?: string
  onValueChange?: (value: string) => void
  options: SelectOption[]
  placeholder?: string
  /** className for the trigger element. */
  triggerClassName?: string
  /** passthrough id (for label association inside forms). */
  id?: string
  disabled?: boolean
  name?: string
}

export function SelectField({
  value,
  onValueChange,
  options,
  placeholder,
  triggerClassName,
  id,
  disabled,
  name,
}: SelectFieldProps) {
  const renderLabel = React.useCallback(
    (v: unknown) =>
      options.find((o) => o.value === v)?.label ?? placeholder ?? (v as string),
    [options, placeholder],
  )

  return (
    <Select
      value={value}
      onValueChange={onValueChange ? (v) => onValueChange(v ?? "") : undefined}
      disabled={disabled}
      name={name}
    >
      <SelectTrigger id={id} className={cn("w-full", triggerClassName)}>
        <SelectValue placeholder={placeholder}>{renderLabel}</SelectValue>
      </SelectTrigger>
      {/*
        Force the dropdown to always open BELOW the trigger with a predictable
        gap, and disable auto-flip: when there is not enough vertical space the
        list stays on the bottom side and shifts/constrains its height instead
        of moving to the top. The popup is already scrollable
        (max-h-(--available-height) + overflow-y-auto), so long option lists
        remain usable in tight layouts.
      */}
      <SelectContent
        alignItemWithTrigger={false}
        side="bottom"
        sideOffset={4}
        align="start"
        collisionAvoidance={{ side: "shift", align: "shift", fallbackAxisSide: "none" }}
      >
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
