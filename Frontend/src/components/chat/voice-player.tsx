"use client";

import * as React from "react";
import { Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface VoicePlayerProps {
  src?: string;
  duration?: number;
  isMe?: boolean;
}

/**
 * Deterministic pseudo-random waveform generator based on audio source string.
 * Mimics natural voice cadence with dynamic peaks and pauses without network overhead.
 */
function getWaveformBars(seedKey: string, count = 28): number[] {
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash << 5) - hash + seedKey.charCodeAt(i);
    hash |= 0;
  }

  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    // Generate pseudo-random value with speech rhythm phrasing
    const seed = Math.sin(hash + i * 0.82) * 10000;
    const pseudo = seed - Math.floor(seed);

    // Natural vocal cadence: smooth curve with dynamic variations
    const curve = Math.sin((i / (count - 1)) * Math.PI);
    const amplitude = 0.2 + pseudo * 0.55 + curve * 0.25;
    bars.push(Math.max(0.18, Math.min(1, amplitude)));
  }
  return bars;
}

export function VoicePlayer({ src, duration, isMe }: VoicePlayerProps) {
  const audioRef = React.useRef<HTMLAudioElement | null>(null);
  const playerIdRef = React.useRef<string>(`voice_${Math.random().toString(36).substring(2, 9)}`);
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [currentTime, setCurrentTime] = React.useState(0);
  const [audioDuration, setAudioDuration] = React.useState(duration || 0);
  const [isScrubbing, setIsScrubbing] = React.useState(false);

  const waveformBars = React.useMemo(() => {
    return getWaveformBars(src || "", 28);
  }, [src]);

  React.useEffect(() => {
    if (!src) return;
    const audio = new Audio(src);
    audioRef.current = audio;

    const onLoadedMetadata = () => {
      if (audio.duration && !isNaN(audio.duration) && isFinite(audio.duration)) {
        setAudioDuration(audio.duration);
      }
    };

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    // Pause this player if another voice message starts playing anywhere in the app
    const onGlobalVoicePlay = (e: Event) => {
      const customEvent = e as CustomEvent<{ id: string }>;
      if (customEvent.detail?.id !== playerIdRef.current) {
        audio.pause();
        setIsPlaying(false);
      }
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    window.addEventListener("amlak-voice-play", onGlobalVoicePlay);

    return () => {
      audio.pause();
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      window.removeEventListener("amlak-voice-play", onGlobalVoicePlay);
      audioRef.current = null;
    };
  }, [src]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      window.dispatchEvent(
        new CustomEvent("amlak-voice-play", { detail: { id: playerIdRef.current } }),
      );
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const handleSeekEvent = (clientX: number, target: HTMLDivElement) => {
    if (!audioRef.current) return;
    const effectiveDuration = audioDuration > 0 ? audioDuration : (duration || 0);
    if (!effectiveDuration) return;

    const rect = target.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * effectiveDuration;

    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  if (!src) return null;

  const displayDuration = audioDuration > 0 ? audioDuration : (duration || 0);
  const progressRatio = displayDuration > 0 ? currentTime / displayDuration : 0;

  return (
    <div
      dir="ltr"
      className={cn(
        "flex items-center gap-3 rounded-2xl p-1.5 min-w-[210px] max-w-[290px] select-none",
        isMe ? "text-primary-foreground" : "text-card-foreground",
      )}
    >
      {/* Play / Pause Action Button */}
      <Button
        type="button"
        size="icon"
        variant="ghost"
        onClick={togglePlay}
        className={cn(
          "h-10 w-10 shrink-0 rounded-full shadow-xs transition-transform active:scale-95",
          isMe
            ? "bg-primary-foreground text-primary hover:bg-primary-foreground/90"
            : "bg-primary text-primary-foreground hover:bg-primary/90",
        )}
      >
        {isPlaying ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="h-4 w-4 fill-current translate-x-0.5" />
        )}
      </Button>

      {/* Waveform Equalizer Timeline & Timers */}
      <div className="flex-1 flex flex-col justify-center min-w-0 gap-1">
        <div
          role="slider"
          aria-label="موقعیت پخش ویس"
          aria-valuemin={0}
          aria-valuemax={displayDuration}
          aria-valuenow={currentTime}
          tabIndex={0}
          onClick={(e) => handleSeekEvent(e.clientX, e.currentTarget)}
          onPointerDown={(e) => {
            setIsScrubbing(true);
            handleSeekEvent(e.clientX, e.currentTarget);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (isScrubbing) {
              handleSeekEvent(e.clientX, e.currentTarget);
            }
          }}
          onPointerUp={(e) => {
            setIsScrubbing(false);
            try {
              e.currentTarget.releasePointerCapture(e.pointerId);
            } catch {}
          }}
          className="relative h-7 w-full flex items-center justify-between gap-[2px] cursor-pointer touch-none select-none py-1 group"
        >
          {waveformBars.map((bar, idx) => {
            const barProgress = (idx + 0.5) / waveformBars.length;
            const isPlayed = barProgress <= progressRatio;
            const barHeightPx = Math.round(bar * 20 + 4);

            return (
              <span
                key={idx}
                style={{ height: `${barHeightPx}px` }}
                className={cn(
                  "w-[3px] rounded-full transition-all duration-75",
                  isPlayed
                    ? isMe
                      ? "bg-primary-foreground"
                      : "bg-primary"
                    : isMe
                      ? "bg-primary-foreground/30 group-hover:bg-primary-foreground/45"
                      : "bg-muted-foreground/30 group-hover:bg-muted-foreground/45",
                  isPlaying && Math.abs(barProgress - progressRatio) < 0.04 && "scale-y-125",
                )}
              />
            );
          })}
        </div>

        {/* Duration / Current Time */}
        <div
          className={cn(
            "flex justify-between text-[10px] font-mono leading-none px-0.5",
            isMe ? "text-primary-foreground/75" : "text-muted-foreground",
          )}
        >
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(displayDuration)}</span>
        </div>
      </div>
    </div>
  );
}
