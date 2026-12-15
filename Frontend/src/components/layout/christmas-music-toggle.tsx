"use client";

import * as React from "react";
import { Music2Icon, VolumeXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { resolveEffectiveFestiveMode, useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import {
  CHRISTMAS_AUDIO_SRC,
  CHRISTMAS_AUDIO_VOLUME,
  getChristmasMusicA11y,
} from "./christmas-music-utils";

/**
 * Optional, opt-in Christmas background music toggle shown in TopNav ONLY
 * while the Christmas theme is active. Loads audio lazily on first click,
 * never autoplays, and stops automatically when Christmas mode is turned off.
 */
export function ChristmasMusicToggle() {
  const mounted = useMounted();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);

  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const effectivePlaying = isFestive && isPlaying;

  // Pause audio whenever Christmas mode turns off or component unmounts.
  React.useEffect(() => {
    if (!effectivePlaying && audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
  }, [effectivePlaying]);

  React.useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  if (!isFestive) return null;

  const handleToggle = () => {
    if (effectivePlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
      return;
    }

    if (!audioRef.current) {
      const audio = new Audio(CHRISTMAS_AUDIO_SRC);
      audio.loop = true;
      audio.preload = "none";
      audio.volume = CHRISTMAS_AUDIO_VOLUME;
      audioRef.current = audio;
    }

    audioRef.current.volume = CHRISTMAS_AUDIO_VOLUME;
    setIsPlaying(true);
    void audioRef.current.play().catch(() => {
      setIsPlaying(false);
    });
  };

  const { label, ariaPressed } = getChristmasMusicA11y(effectivePlaying);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={ariaPressed}
      title={label}
      onClick={handleToggle}
      className={cn(
        "relative transition-colors",
        effectivePlaying
          ? "text-[var(--festive-gold)] hover:bg-[var(--festive-gold)]/10"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {effectivePlaying ? (
        <Music2Icon className="size-4 animate-pulse" />
      ) : (
        <VolumeXIcon className="size-4" />
      )}
      {effectivePlaying ? (
        <span
          aria-hidden="true"
          className="absolute end-1 top-1 size-1.5 rounded-full bg-[var(--festive-gold)] ring-1 ring-card"
        />
      ) : null}
    </Button>
  );
}
