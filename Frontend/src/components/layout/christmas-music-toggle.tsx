"use client";

import * as React from "react";
import { Music2Icon, VolumeXIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useMounted } from "@/hooks/use-mounted";
import { resolveEffectiveFestiveMode, useUIStore } from "@/store/ui-store";
import { cn } from "@/lib/utils";
import {
  CHRISTMAS_MELODY,
  beatsToSeconds,
  getChristmasMusicA11y,
} from "./christmas-music-utils";

type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

/**
 * Plays a single warm music-box / celesta note via Web Audio API.
 */
function playMusicBoxNote(
  ctx: AudioContext,
  destination: AudioNode,
  freq: number,
  startTime: number,
  durationSec: number,
) {
  if (freq <= 0) return;

  const noteGain = ctx.createGain();
  const release = Math.min(1.15, Math.max(0.55, durationSec * 1.45));

  noteGain.gain.setValueAtTime(0.0001, startTime);
  noteGain.gain.linearRampToValueAtTime(0.85, startTime + 0.012);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, startTime + release);
  noteGain.connect(destination);

  // Fundamental pure tone
  const fundamental = ctx.createOscillator();
  fundamental.type = "sine";
  fundamental.frequency.setValueAtTime(freq, startTime);
  fundamental.connect(noteGain);
  fundamental.start(startTime);
  fundamental.stop(startTime + release + 0.03);

  // Soft octave chime overtone for cozy celesta shimmer
  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.16, startTime);
  harmonicGain.gain.exponentialRampToValueAtTime(
    0.0001,
    startTime + release * 0.55,
  );
  harmonicGain.connect(noteGain);

  const overtone = ctx.createOscillator();
  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(freq * 2, startTime);
  overtone.connect(harmonicGain);
  overtone.start(startTime);
  overtone.stop(startTime + release * 0.6 + 0.02);
}

/**
 * Optional, opt-in Christmas music-box toggle shown in TopNav ONLY while
 * the Christmas theme is active. Never autoplays; stops automatically if
 * the user disables Christmas mode.
 */
export function ChristmasMusicToggle() {
  const mounted = useMounted();
  const christmasTheme = useUIStore((s) => s.christmasTheme);
  const isFestive = resolveEffectiveFestiveMode(mounted, christmasTheme);

  const [isPlaying, setIsPlaying] = React.useState(false);
  const effectivePlaying = isFestive && isPlaying;

  React.useEffect(() => {
    if (!effectivePlaying) return;

    const AudioCtx =
      window.AudioContext || (window as WebkitWindow).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 3200;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.11;
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    let noteIndex = 0;
    let nextNoteTime = ctx.currentTime + 0.08;
    let timerId = 0;
    let disposed = false;

    const scheduleAhead = () => {
      if (disposed) return;
      while (nextNoteTime < ctx.currentTime + 0.35) {
        const note = CHRISTMAS_MELODY[noteIndex]!;
        const dur = beatsToSeconds(note.beats);
        playMusicBoxNote(ctx, filter, note.freq, nextNoteTime, dur);
        nextNoteTime += dur;
        noteIndex = (noteIndex + 1) % CHRISTMAS_MELODY.length;
      }
      timerId = window.setTimeout(scheduleAhead, 120);
    };

    void ctx.resume().then(() => {
      if (!disposed) scheduleAhead();
    });

    return () => {
      disposed = true;
      window.clearTimeout(timerId);
      try {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.03);
      } catch {
        /* ignore if context already closed */
      }
      void ctx.close().catch(() => {
        /* ignore close errors */
      });
    };
  }, [effectivePlaying]);

  if (!isFestive) return null;

  const { label, ariaPressed } = getChristmasMusicA11y(effectivePlaying);

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-pressed={ariaPressed}
      title={label}
      onClick={() => setIsPlaying((prev) => !prev)}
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
