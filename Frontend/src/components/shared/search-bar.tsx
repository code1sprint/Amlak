"use client";

import * as React from "react";
import { SearchIcon, XIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { useDebounce } from "@/hooks/use-debounce";

export interface SearchBarProps {
  /** Controlled value of the input. */
  value: string;
  /** Fired with the latest (raw) value on every keystroke. */
  onChange: (value: string) => void;
  /** Fired with the debounced value (default 300ms). */
  onDebouncedChange?: (value: string) => void;
  /** Fired when the clear button is pressed (or input emptied). */
  onClear?: () => void;
  placeholder?: string;
  /** Debounce window in ms for `onDebouncedChange`. */
  debounceMs?: number;
  className?: string;
}

/**
 * Search input with a leading icon, clear button, and built-in debouncing.
 *
 * The raw `value`/`onChange` keep the input fully controlled & responsive,
 * while `onDebouncedChange` emits a throttled value (via `useDebounce`) that
 * is safe to wire to a query/network call.
 */
export function SearchBar({
  value,
  onChange,
  onDebouncedChange,
  onClear,
  placeholder = "Search…",
  debounceMs = 300,
  className,
}: SearchBarProps) {
  const debounced = useDebounce(value, debounceMs);
  const firstRun = React.useRef(true);

  React.useEffect(() => {
    // Skip the initial emit so we don't fire on mount.
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    onDebouncedChange?.(debounced);
  }, [debounced, onDebouncedChange]);

  const handleClear = () => {
    onChange("");
    onClear?.();
  };

  return (
    <div className={cn("relative w-full", className)}>
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="md:h-9 w-full pl-9 pr-10 md:pl-8 md:pr-8"
        aria-label={placeholder}
      />
      {value ? (
        <button
          type="button"
          onClick={handleClear}
          className="absolute top-1/2 right-1 md:right-2 flex size-9 md:size-5 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          aria-label="پاک کردن جستجو"
        >
          <XIcon className="size-3.5" />
        </button>
      ) : null}
    </div>
  );
}
