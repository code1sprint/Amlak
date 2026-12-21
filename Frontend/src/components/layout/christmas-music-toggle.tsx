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

let sharedAudio: HTMLAudioElement | null = null;

/**
 * Eagerly creates and preloads the shared Christmas audio element so playback
 * starts immediately without waiting for TopNav/toggle mount or full download.
 */
export function getOrPreloadChristmasAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!sharedAudio) {
    const audio = new Audio(CHRISTMAS_AUDIO_SRC);
    audio.loop = true;
    audio.preload = "auto";
    audio.volume = CHRISTMAS_AUDIO_VOLUME;
    audio.load();
    sharedAudio = audio;
  }
  sharedAudio.volume = CHRISTMAS_AUDIO_VOLUME;
  return sharedAudio;
}

/**
 * Updates `christmasMusic` in `useUIStore` and immediately plays or pauses the
 * shared audio element inside the caller's user-gesture turn.
 */
export function setChristmasMusicPlayback(enabled: boolean): void {
  useUIStore.getState().setChristmasMusic(enabled);
  if (!enabled) {
    sharedAudio?.pause();
    return;
  }
  const audio = getOrPreloadChristmasAudio();
  void audio?.play().catch(() => {
    // Autoplay/gesture fallback in ChristmasMusicToggle handles retries.
  });
}

/**
 * Christmas background music toggle shown in TopNav while the Christmas theme
 * is active. Enabled by default (`christmasMusic: true`), attempts autoplay on
 * mount with a first-gesture fallback if the browser blocks unmuted autoplay,
 * and stops automatically when Christmas mode or music is turned off.
 */
export function ChristmasMusicToggle() {
  const mounted = useMounted();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const christmasMusic = useUIStore((s) => s.christmasMusic);
  const setChristmasMusic = useUIStore((s) => s.setChristmasMusic);
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);

  const buttonRef = React.useRef<HTMLButtonElement | null>(null);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const effectivePlaying = isFestive && christmasMusic && isPlaying;

  const ensureAudio = React.useCallback(() => {
    return getOrPreloadChristmasAudio()!;
  }, []);

  React.useEffect(() => {
    if (!isFestive || !christmasMusic) {
      if (sharedAudio && !sharedAudio.paused) {
        sharedAudio.pause();
      }
      return;
    }

    let cancelled = false;
    const audio = ensureAudio();

    const removeGestureListeners = () => {
      window.removeEventListener("pointerdown", onFirstGesture, true);
      window.removeEventListener("touchstart", onFirstGesture, true);
      window.removeEventListener("keydown", onFirstGesture, true);
    };

    const tryPlay = () => {
      void audio
        .play()
        .then(() => {
          if (cancelled) {
            audio.pause();
            return;
          }
          setIsPlaying(true);
          removeGestureListeners();
        })
        .catch(() => {
          if (!cancelled) {
            setIsPlaying(false);
          }
        });
    };

    const onFirstGesture = (event: Event) => {
      if (
        event.target instanceof Node &&
        buttonRef.current?.contains(event.target)
      ) {
        return;
      }
      tryPlay();
    };

    window.addEventListener("pointerdown", onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("touchstart", onFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener("keydown", onFirstGesture, {
      capture: true,
      passive: true,
    });

    tryPlay();

    return () => {
      cancelled = true;
      removeGestureListeners();
    };
  }, [isFestive, christmasMusic, ensureAudio]);

  React.useEffect(() => {
    return () => {
      if (sharedAudio) {
        sharedAudio.pause();
      }
    };
  }, []);

  if (!isFestive) return null;

  const handleToggle = () => {
    if (effectivePlaying) {
      sharedAudio?.pause();
      setIsPlaying(false);
      setChristmasMusic(false);
      return;
    }

    setChristmasMusic(true);
    const audio = ensureAudio();
    setIsPlaying(true);
    void audio.play().catch(() => {
      setIsPlaying(false);
    });
  };

  const { label, ariaPressed } = getChristmasMusicA11y(effectivePlaying);

  return (
    <Button
      ref={buttonRef}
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
