"use client";

/**
 * Searchable combobox built on Popover + filtered list.
 * Used for customer / consultant pickers that need typeahead.
 */

import * as React from "react";
import { CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
  /** Extra text matched by search (e.g. phone, role). */
  keywords?: string;
  disabled?: boolean;
}

export interface SearchableSelectProps {
  id?: string;
  value?: string;
  onValueChange?: (value: string) => void;
  options: SearchableSelectOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  /** Accessible name for the trigger. */
  "aria-label"?: string;
  /** Callback when user wants to create a new option from search query */
  onCreateOption?: (query: string) => void;
  /** Custom label for the create option button (default: "افزودن «query» به لیست") */
  createLabel?: (query: string) => string;
}

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

export function SearchableSelect({
  id,
  value,
  onValueChange,
  options,
  placeholder = "انتخاب…",
  searchPlaceholder = "جستجو…",
  emptyText = "موردی یافت نشد",
  disabled,
  className,
  "aria-label": ariaLabel,
  onCreateOption,
  createLabel,
}: SearchableSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");

  const selected = options.find((o) => o.value === value);

  const filtered = React.useMemo(() => {
    const q = normalize(query);
    if (!q) return options;
    return options.filter((o) => {
      const hay = normalize(`${o.label} ${o.keywords ?? ""} ${o.value}`);
      return hay.includes(q);
    });
  }, [options, query]);

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setQuery("");
      }}
    >
      <PopoverTrigger
        render={
          <Button
            id={id}
            type="button"
            variant="outline"
            disabled={disabled}
            aria-label={ariaLabel}
            className={cn(
              "h-11 md:h-8 w-full justify-between gap-2 px-2.5 text-base md:text-sm font-normal",
              !selected && "text-muted-foreground",
              className,
            )}
          />
        }
      >
        <span className="truncate text-start">
          {selected?.label ?? placeholder}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        sideOffset={4}
        className="w-[var(--anchor-width)] min-w-[240px] p-2"
        style={
          {
            // Prefer matching trigger width when available
            ["--anchor-width" as string]: "var(--anchor-width, 100%)",
          } as React.CSSProperties
        }
      >
        <div className="relative mb-2">
          <SearchIcon className="pointer-events-none absolute start-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                const trimmed = query.trim();
                if (filtered.length === 1) {
                  e.preventDefault();
                  onValueChange?.(filtered[0].value);
                  setOpen(false);
                  setQuery("");
                } else if (onCreateOption && trimmed && !options.some((o) => normalize(o.label) === normalize(trimmed))) {
                  e.preventDefault();
                  onCreateOption(trimmed);
                  setOpen(false);
                  setQuery("");
                }
              }
            }}
            placeholder={searchPlaceholder}
            className="h-10 md:h-8 ps-8"
            autoFocus
          />
        </div>
        <ul className="max-h-56 space-y-0.5 overflow-y-auto">
          {filtered.length === 0 ? (
            <li className="px-2 py-3 text-center text-xs text-muted-foreground">
              {emptyText}
            </li>
          ) : (
            filtered.map((o) => {
              const isSelected = o.value === value;
              return (
                <li key={o.value}>
                  <button
                    type="button"
                    disabled={o.disabled}
                    className={cn(
                      "flex min-h-10 md:min-h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-sm hover:bg-muted disabled:opacity-50",
                      isSelected && "bg-muted",
                    )}
                    onClick={() => {
                      onValueChange?.(o.value);
                      setOpen(false);
                      setQuery("");
                    }}
                  >
                    <span className="min-w-0 flex-1 truncate">{o.label}</span>
                    {isSelected ? (
                      <CheckIcon className="size-3.5 shrink-0 text-primary" />
                    ) : null}
                  </button>
                </li>
              );
            })
          )}
          {onCreateOption && query.trim() && !options.some((o) => normalize(o.label) === normalize(query.trim())) ? (
            <li className="border-t border-border/60 pt-1 mt-1">
              <button
                type="button"
                className="flex min-h-10 md:min-h-8 w-full items-center gap-2 rounded-md px-2 py-1.5 text-start text-xs font-medium text-primary hover:bg-primary/10 transition-colors"
                onClick={() => {
                  const trimmed = query.trim();
                  onCreateOption(trimmed);
                  setOpen(false);
                  setQuery("");
                }}
              >
                <PlusIcon className="size-3.5 shrink-0" />
                <span className="min-w-0 flex-1 truncate">
                  {createLabel ? createLabel(query.trim()) : `افزودن «${query.trim()}» به لیست`}
                </span>
              </button>
            </li>
          ) : null}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
