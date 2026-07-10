"use client"

/**
 * AMLAK CRM — Jalali (Shamsi) DatePicker & DateTimePicker
 * -------------------------------------------------------
 * End-to-end Solar-Hijri date selection built from the project's shadcn/ui
 * primitives:
 *
 *   Popover  →  Calendar (Jalali grid)  →  optional TimePicker
 *
 * The selected value is a native `Date` (kept transport-agnostic / ISO), while
 * everything the user *sees* — trigger label, grid, captions, weekday headers,
 * digits — is formatted in Shamsi via `src/lib/jalali.ts`.
 */

import * as React from "react"
import { CalendarIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { TimePicker } from "@/components/ui/time-picker"
import { formatJalali } from "@/lib/jalali"

type Granularity = "day" | "minute"

interface DatePickerProps {
  /** Controlled selected date. */
  value?: Date
  /** Fired with the newly selected date. */
  onChange?: (value: Date) => void
  /** Include a time selector. Defaults to `day` (date-only). */
  granularity?: Granularity
  /** Placeholder shown when no value is selected. */
  placeholder?: string
  className?: string
  /** Disable specific dates (forwarded to the calendar). */
  disabled?: (date: Date) => boolean
}

export function DatePicker({
  value,
  onChange,
  granularity = "day",
  placeholder,
  className,
  disabled,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const isDateTime = granularity === "minute"

  const placeholderText =
    placeholder ?? (isDateTime ? "انتخاب تاریخ و زمان" : "انتخاب تاریخ")

  const handleSelect = (next: Date | undefined) => {
    if (!next) return
    // Preserve any previously selected time when switching days.
    if (value && isDateTime) {
      const merged = new Date(next)
      merged.setHours(value.getHours(), value.getMinutes(), 0, 0)
      onChange?.(merged)
    } else {
      onChange?.(next)
    }
    if (!isDateTime) setOpen(false)
  }

  const formatPattern = isDateTime ? "yyyy/MM/dd - HH:mm" : "yyyy/MM/dd"

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            type="button"
            className={cn(
              "w-full justify-start text-right font-normal",
              !value && "text-muted-foreground",
              className,
            )}
          />
        }
      >
        <CalendarIcon className="ms-0 me-2 size-4 text-muted-foreground" />
        {value ? formatJalali(value, formatPattern) : placeholderText}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={handleSelect}
          disabled={disabled}
          autoFocus
        />
        {isDateTime ? (
          <div className="border-t p-2">
            <TimePicker value={value} onChange={onChange} />
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

/**
 * Convenience wrapper for date + time selection. Behaves identically to
 * `<DatePicker granularity="minute" />` but is more discoverable in imports.
 */
export function DateTimePicker(props: Omit<DatePickerProps, "granularity">) {
  return <DatePicker {...props} granularity="minute" />
}
