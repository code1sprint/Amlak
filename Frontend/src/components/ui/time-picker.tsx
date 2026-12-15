"use client"

/**
 * AMLAK CRM — TimePicker (shadcn/ui)
 * -----------------------------------
 * A 24-hour time selector built on the project's `<Select />` dropdown and
 * `<Popover />` primitives. Digits are rendered in Persian numerals to stay
 * consistent with the Jalali calendar used across the app.
 *
 * The component works on native `Date` objects so it composes cleanly with the
 * Jalali `<Calendar />` (see `DatePicker`/`DateTimePicker`). Only the time
 * portion of the supplied date is ever mutated.
 */

import * as React from "react"
import { ClockIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { formatJalali, toPersianDigits } from "@/lib/jalali"

const HOURS = Array.from({ length: 24 }, (_, i) => i)

interface TimePickerProps {
  /** Controlled date value — only the time portion is read/changed. */
  value?: Date
  /** Called with a new `Date` whenever the hour or minute changes. */
  onChange?: (value: Date) => void
  /** Minute step for the minute list. Defaults to 5. */
  minuteStep?: number
  className?: string
  /** Whether to render a plain trigger (button with a clock icon). */
  triggerClassName?: string
}

function pad2(n: number): string {
  return n.toString().padStart(2, "0")
}

export function TimePicker({
  value,
  onChange,
  minuteStep = 5,
  className,
  triggerClassName,
}: TimePickerProps) {
  const [open, setOpen] = React.useState(false)
  const date = value ?? new Date()
  const hour = date.getHours()
  const minute = date.getMinutes()

  const minutes = React.useMemo(
    () =>
      Array.from({ length: Math.ceil(60 / minuteStep) }, (_, i) =>
        Math.min(i * minuteStep, 59),
      ),
    [minuteStep],
  )

  const updateTime = (nextHour: number, nextMinute: number) => {
    const next = value ? new Date(value) : new Date()
    next.setHours(nextHour, nextMinute, 0, 0)
    onChange?.(next)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            type="button"
            className={cn("w-full justify-start text-right font-normal", triggerClassName)}
          />
        }
      >
        <ClockIcon className="ms-1 me-2 size-4 text-muted-foreground" />
        {value ? (
          <span dir="ltr">
            {toPersianDigits(pad2(hour))}:{toPersianDigits(pad2(minute))}
          </span>
        ) : (
          <span className="text-muted-foreground">انتخاب زمان</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className={cn("flex items-center gap-2", className)} dir="rtl">
          <div className="flex flex-col gap-1">
            <Label className="text-center text-xs text-muted-foreground">
              ساعت
            </Label>
            <Select
              value={String(hour)}
              onValueChange={(v) => updateTime(Number(v), minute)}
              items={HOURS.map((h) => ({ value: String(h), label: toPersianDigits(pad2(h)) }))}
            >
              <SelectTrigger className="w-16 justify-center">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HOURS.map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {toPersianDigits(pad2(h))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <span className="mt-5 text-muted-foreground">:</span>

          <div className="flex flex-col gap-1">
            <Label className="text-center text-xs text-muted-foreground">
              دقیقه
            </Label>
            <Select
              value={String(minute)}
              onValueChange={(v) => updateTime(hour, Number(v))}
              items={minutes.map((m) => ({ value: String(m), label: toPersianDigits(pad2(m)) }))}
            >
              <SelectTrigger className="w-16 justify-center">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {minutes.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {toPersianDigits(pad2(m))}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="mt-5"
            onClick={() => setOpen(false)}
          >
            تأیید
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/**
 * A standalone, form-friendly time input. Renders a labeled trigger that shows
 * the Jalali-formatted time and opens a `TimePicker` popover. Drop-in
 * replacement for a native `<input type="time">` that respects the Shamsi UX.
 */
export function TimePickerInput({
  value,
  onChange,
  className,
}: {
  value?: Date
  onChange?: (value: Date) => void
  className?: string
}) {
  const [open, setOpen] = React.useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            type="button"
            className={cn(
              "md:h-9 w-full justify-start text-right font-normal",
              className,
            )}
          />
        }
      >
        <ClockIcon className="ms-0 me-2 size-4 text-muted-foreground" />
        {value ? (
          <span dir="ltr">{formatJalali(value, "HH:mm")}</span>
        ) : (
          <span className="text-muted-foreground">--:--</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <TimePicker value={value} onChange={onChange} />
      </PopoverContent>
    </Popover>
  )
}

export { Input as TimeInput }
