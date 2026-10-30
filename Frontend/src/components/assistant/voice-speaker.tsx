"use client";

/**
 * AMLAK CRM — Assistant Message Text-to-Speech (TTS) Speaker Button.
 *
 * Uses AvalAI's high-fidelity Persian TTS (tts-1 / tts-1-hd) with in-memory caching.
 */

import * as React from "react";
import { Loader2Icon, SquareIcon, Volume2Icon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { synthesizeSpeech } from "@/services/assistant-service";

interface VoiceSpeakerProps {
  text: string;
  className?: string;
}

// In-memory audio URL cache: text -> objectURL
const audioCache = new Map<string, string>();
let currentAudio: HTMLAudioElement | null = null;
let currentStopCallback: (() => void) | null = null;

export function stopAnyActiveAudio() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (currentStopCallback) {
    currentStopCallback();
    currentStopCallback = null;
  }
}

function cleanTextForSpeech(raw: string, maxChars = 800): string {
  let t = raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<[^>]*>/g, "") // strip HTML
    .replace(/```[\s\S]*?```/g, "") // strip code blocks
    .replace(/\|[^\n]+\|/g, "") // strip markdown tables
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // strip markdown links
    .replace(/[*_#`~]+/g, " ") // strip markdown formatting
    .replace(/[ \t]+/g, " ")
    .replace(/\n{2,}/g, "\n")
    .trim();

  if (t.length <= maxChars) {
    return t;
  }

  // Cut at natural sentence break if possible
  const cut = t.slice(0, maxChars);
  for (const punct of ["\n", ".", "!", "؟", "؛", "،"]) {
    const idx = cut.lastIndexOf(punct);
    if (idx > maxChars * 0.5) {
      return cut.slice(0, idx + 1).trim();
    }
  }

  return cut.trim() + "…";
}

export function VoiceSpeaker({ text, className }: VoiceSpeakerProps) {
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const isPlayingRef = React.useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  React.useEffect(() => {
    return () => {
      if (isPlayingRef.current) {
        stopAnyActiveAudio();
      }
    };
  }, []);

  async function handleToggle() {
    if (isPlaying || isLoading) {
      stopAnyActiveAudio();
      setIsPlaying(false);
      setIsLoading(false);
      return;
    }

    stopAnyActiveAudio();

    const cleanText = cleanTextForSpeech(text);
    if (!cleanText) {
      toast.error("متنی برای خواندن وجود ندارد");
      return;
    }

    setIsLoading(true);

    try {
      let audioUrl = audioCache.get(cleanText);

      if (!audioUrl) {
        const res = await synthesizeSpeech(cleanText);

        if (!res.audioBase64) {
          throw new Error("داده صوتی از سرور دریافت نشد");
        }

        const binaryString = atob(res.audioBase64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
        const blob = new Blob([bytes], { type: `audio/${res.format || "mp3"}` });
        audioUrl = URL.createObjectURL(blob);
        audioCache.set(cleanText, audioUrl);
      }

      const audio = new Audio(audioUrl);
      currentAudio = audio;
      currentStopCallback = () => {
        setIsPlaying(false);
      };

      audio.onended = () => {
        setIsPlaying(false);
        currentAudio = null;
        currentStopCallback = null;
      };

      audio.onerror = () => {
        setIsPlaying(false);
        currentAudio = null;
        currentStopCallback = null;
        toast.error("خطا در پخش فایل صوتی");
      };

      await audio.play();
      setIsPlaying(true);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تولید صوت ناموفق بود");
      setIsPlaying(false);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon-xs"
      className={
        className ??
        "size-6 shrink-0 text-muted-foreground opacity-70 transition-opacity hover:text-foreground hover:opacity-100"
      }
      aria-label={isPlaying ? "توقف خواندن صوتی" : isLoading ? "در حال دریافت صوت…" : "خواندن صوتی پیام"}
      title={isPlaying ? "توقف خواندن صوتی" : isLoading ? "در حال دریافت صوت (برای لغو کلیک کنید)" : "خواندن صوتی پیام"}
      onClick={() => void handleToggle()}
    >
      {isLoading ? (
        <Loader2Icon className="size-3.5 animate-spin text-primary" />
      ) : isPlaying ? (
        <SquareIcon className="size-3 text-red-500 fill-red-500 animate-pulse" />
      ) : (
        <Volume2Icon className="size-3.5" />
      )}
    </Button>
  );
}
