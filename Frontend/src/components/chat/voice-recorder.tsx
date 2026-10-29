"use client";

import * as React from "react";
import { Mic, Square, Trash2, Send, Play, Pause } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface VoiceRecorderProps {
  onSend: (audioBlob: Blob, durationSeconds: number) => Promise<void> | void;
  onCancel: () => void;
  disabled?: boolean;
}

/**
 * Generates natural waveform bar amplitudes for the preview audio.
 */
function getWaveformBars(seedKey: string, count = 26): number[] {
  let hash = 0;
  for (let i = 0; i < seedKey.length; i++) {
    hash = (hash << 5) - hash + seedKey.charCodeAt(i);
    hash |= 0;
  }

  const bars: number[] = [];
  for (let i = 0; i < count; i++) {
    const seed = Math.sin(hash + i * 0.82) * 10000;
    const pseudo = seed - Math.floor(seed);
    const curve = Math.sin((i / (count - 1)) * Math.PI);
    const amplitude = 0.2 + pseudo * 0.55 + curve * 0.25;
    bars.push(Math.max(0.18, Math.min(1, amplitude)));
  }
  return bars;
}

export function VoiceRecorder({ onSend, onCancel, disabled }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = React.useState(true);
  const [duration, setDuration] = React.useState(0);
  const [audioBlob, setAudioBlob] = React.useState<Blob | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = React.useState(false);
  const [previewCurrentTime, setPreviewCurrentTime] = React.useState(0);
  const [isScrubbingPreview, setIsScrubbingPreview] = React.useState(false);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const streamRef = React.useRef<MediaStream | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);
  const previewAudioRef = React.useRef<HTMLAudioElement | null>(null);

  const isRecordingRef = React.useRef(true);
  const recordingStartTimeRef = React.useRef<number>(0);

  const canvasRef = React.useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = React.useRef<AudioContext | null>(null);
  const analyserRef = React.useRef<AnalyserNode | null>(null);
  const animationFrameRef = React.useRef<number | null>(null);

  const previewBars = React.useMemo(() => {
    return getWaveformBars(audioBlob ? `${audioBlob.size}_${duration}` : "preview", 26);
  }, [audioBlob, duration]);

  const cleanupAudioVisualizer = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      void audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
  };

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      if (audioCtx.state === "suspended") {
        void audioCtx.resume();
      }

      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64; // 32 frequency bins
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const renderFrame = () => {
        if (!isRecordingRef.current || !analyserRef.current) return;

        const canvas = canvasRef.current;
        if (canvas) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const bufferLength = analyserRef.current.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);
            analyserRef.current.getByteFrequencyData(dataArray);

            const width = canvas.width;
            const height = canvas.height;
            ctx.clearRect(0, 0, width, height);

            // Render sleek rounded bars reacting dynamically to human voice tone and volume
            const numBars = 24;
            const barWidth = 3;
            const gap = 3;
            const totalBarsWidth = numBars * (barWidth + gap) - gap;
            const startX = Math.max(0, (width - totalBarsWidth) / 2);

            for (let i = 0; i < numBars; i++) {
              const dataIndex = Math.min(
                bufferLength - 1,
                Math.floor((i / numBars) * (bufferLength * 0.8)),
              );
              const rawValue = dataArray[dataIndex] || 0;
              const ratio = rawValue / 255;

              // Resting minimum height 4px, dynamically expanding with voice energy
              const barHeight = Math.max(4, Math.round(ratio * (height - 6) + 4));
              const x = startX + i * (barWidth + gap);
              const y = Math.round((height - barHeight) / 2);

              // Reactive tone color: gentle sky blue -> vivid indigo -> energetic rose at speech peaks
              if (ratio > 0.5) {
                ctx.fillStyle = "rgba(239, 68, 68, 0.95)";
              } else if (ratio > 0.2) {
                ctx.fillStyle = "rgba(99, 102, 241, 0.9)";
              } else {
                ctx.fillStyle = "rgba(59, 130, 246, 0.8)";
              }

              ctx.beginPath();
              if (typeof ctx.roundRect === "function") {
                ctx.roundRect(x, y, barWidth, barHeight, 1.5);
              } else {
                ctx.rect(x, y, barWidth, barHeight);
              }
              ctx.fill();
            }
          }
        }

        animationFrameRef.current = requestAnimationFrame(renderFrame);
      };

      animationFrameRef.current = requestAnimationFrame(renderFrame);
    } catch {
      // Visualizer is decorative enhancement, fail gracefully
    }
  };

  const stopRecording = () => {
    isRecordingRef.current = false;
    cleanupAudioVisualizer();

    // Freeze and stop the timer immediately
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    if (recordingStartTimeRef.current > 0) {
      const finalSec = Math.max(
        1,
        Math.floor((Date.now() - recordingStartTimeRef.current) / 1000),
      );
      setDuration(finalSec);
    }

    if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async (isCancelled?: () => boolean) => {
    try {
      // Natural voice capture without destructive VoIP echo-cancellation/noise-gating
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            channelCount: 1, // mono
            echoCancellation: false,
            noiseSuppression: false,
            autoGainControl: true,
          },
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      if (isCancelled && isCancelled()) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      startVisualizer(stream);

      // Select optimal codec for compressed high-fidelity speech
      const candidateTypes = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/webm",
        "audio/mp4",
      ];
      let selectedMimeType = "";
      for (const t of candidateTypes) {
        if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) {
          selectedMimeType = t;
          break;
        }
      }

      // 48 kbps provides studio-level voice note clarity while remaining tiny (~360KB/min)
      const recorder = new MediaRecorder(
        stream,
        selectedMimeType
          ? { mimeType: selectedMimeType, audioBitsPerSecond: 48000 }
          : { audioBitsPerSecond: 48000 },
      );

      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = selectedMimeType || recorder.mimeType || "audio/webm";
        const blob = new Blob(audioChunksRef.current, { type: finalMime });
        setAudioBlob(blob);

        // Pre-create preview Audio element with listeners
        const audioUrl = URL.createObjectURL(blob);
        const audio = new Audio(audioUrl);
        previewAudioRef.current = audio;
        audio.ontimeupdate = () => {
          setPreviewCurrentTime(audio.currentTime);
        };
        audio.onended = () => {
          setIsPreviewPlaying(false);
          setPreviewCurrentTime(0);
        };

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }
      };

      recorder.start();
      mediaRecorderRef.current = recorder;
      recordingStartTimeRef.current = Date.now();
      isRecordingRef.current = true;
      setIsRecording(true);
      setDuration(0);
      setPreviewCurrentTime(0);

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      timerRef.current = setInterval(() => {
        if (!isRecordingRef.current) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          return;
        }

        const elapsed = Math.floor(
          (Date.now() - recordingStartTimeRef.current) / 1000,
        );
        if (elapsed >= 300) {
          stopRecording();
        } else {
          setDuration(elapsed);
        }
      }, 250);
    } catch {
      toast.error("دسترسی به میکروفون امکان‌پذیر نیست");
      onCancel();
    }
  };

  React.useEffect(() => {
    let cancelled = false;
    void startRecording(() => cancelled);

    return () => {
      cancelled = true;
      isRecordingRef.current = false;
      cleanupAudioVisualizer();
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (previewAudioRef.current) {
        previewAudioRef.current.pause();
        previewAudioRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const handleTogglePreview = () => {
    if (!previewAudioRef.current) {
      if (!audioBlob) return;
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      previewAudioRef.current = audio;
      audio.ontimeupdate = () => setPreviewCurrentTime(audio.currentTime);
      audio.onended = () => {
        setIsPreviewPlaying(false);
        setPreviewCurrentTime(0);
      };
    }

    const audio = previewAudioRef.current;
    if (isPreviewPlaying) {
      audio.pause();
      setIsPreviewPlaying(false);
    } else {
      audio.play().then(() => setIsPreviewPlaying(true)).catch(() => {});
    }
  };

  const handleSeekPreview = (clientX: number, target: HTMLDivElement) => {
    if (!previewAudioRef.current || !duration) return;
    const rect = target.getBoundingClientRect();
    const clickX = clientX - rect.left;
    const ratio = Math.max(0, Math.min(1, clickX / rect.width));
    const newTime = ratio * duration;
    previewAudioRef.current.currentTime = newTime;
    setPreviewCurrentTime(newTime);
  };

  const handleSend = async () => {
    if (!audioBlob) return;
    isRecordingRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    cleanupAudioVisualizer();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setIsPreviewPlaying(false);
    }
    await onSend(audioBlob, duration);
  };

  const handleCancel = () => {
    isRecordingRef.current = false;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    cleanupAudioVisualizer();
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    onCancel();
  };

  const formatSeconds = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? "0" : ""}${s}`;
  };

  const previewProgressRatio = duration > 0 ? previewCurrentTime / duration : 0;

  return (
    <div className="flex items-center gap-2 bg-muted/90 rounded-full px-4 py-1.5 shadow-sm border animate-in fade-in slide-in-from-bottom-2 duration-200 w-full">
      {/* Delete / Cancel Button */}
      <Button
        type="button"
        size="icon"
        variant="ghost"
        onClick={handleCancel}
        className="h-8 w-8 text-destructive hover:bg-destructive/10 rounded-full shrink-0"
      >
        <Trash2 className="h-4 w-4" />
      </Button>

      {isRecording ? (
        <div className="flex items-center gap-2.5 px-2 flex-1 min-w-0">
          <span className="relative flex h-3 w-3 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
          </span>
          <span className="text-xs font-mono font-medium text-red-600 dark:text-red-400 shrink-0">
            {formatSeconds(duration)}
          </span>

          {/* Live Audio Waveform Canvas */}
          <div className="flex-1 flex items-center justify-center min-w-0 px-2 overflow-hidden">
            <canvas
              ref={canvasRef}
              width={180}
              height={28}
              className="w-full max-w-[180px] h-7 pointer-events-none"
            />
          </div>
        </div>
      ) : (
        /* Preview Waveform Timeline after recording stopped */
        <div dir="ltr" className="flex items-center gap-2 px-1 flex-1 min-w-0">
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleTogglePreview}
            className="h-8 w-8 shrink-0 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-transform active:scale-95"
          >
            {isPreviewPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current translate-x-0.5" />
            )}
          </Button>

          {/* Equalizer Timeline Waveform for Preview */}
          <div
            role="slider"
            aria-label="تایم لاین پیش‌نمایش ویس"
            aria-valuemin={0}
            aria-valuemax={duration}
            aria-valuenow={previewCurrentTime}
            tabIndex={0}
            onClick={(e) => handleSeekPreview(e.clientX, e.currentTarget)}
            onPointerDown={(e) => {
              setIsScrubbingPreview(true);
              handleSeekPreview(e.clientX, e.currentTarget);
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={(e) => {
              if (isScrubbingPreview) {
                handleSeekPreview(e.clientX, e.currentTarget);
              }
            }}
            onPointerUp={(e) => {
              setIsScrubbingPreview(false);
              try {
                e.currentTarget.releasePointerCapture(e.pointerId);
              } catch {}
            }}
            className="relative h-7 flex-1 min-w-[70px] max-w-[220px] flex items-center justify-between gap-[2px] cursor-pointer touch-none select-none py-1 group"
          >
            {previewBars.map((bar, idx) => {
              const barProgress = (idx + 0.5) / previewBars.length;
              const isPlayed = barProgress <= previewProgressRatio;
              const barHeightPx = Math.round(bar * 18 + 4);

              return (
                <span
                  key={idx}
                  style={{ height: `${barHeightPx}px` }}
                  className={cn(
                    "w-[3px] rounded-full transition-all duration-75",
                    isPlayed
                      ? "bg-primary"
                      : "bg-primary/25 group-hover:bg-primary/35",
                    isPreviewPlaying &&
                      Math.abs(barProgress - previewProgressRatio) < 0.05 &&
                      "scale-y-125",
                  )}
                />
              );
            })}
          </div>

          {/* Time indicator (frozen duration or preview progression) */}
          <span className="text-[11px] font-mono text-muted-foreground shrink-0 min-w-8">
            {isPreviewPlaying || previewCurrentTime > 0
              ? `${formatSeconds(Math.floor(previewCurrentTime))} / ${formatSeconds(duration)}`
              : formatSeconds(duration)}
          </span>
        </div>
      )}

      {isRecording ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={stopRecording}
          className="h-8 text-xs gap-1 rounded-full px-3 shrink-0"
        >
          <Square className="h-3.5 w-3.5 fill-current" />
          توقف ضبط
        </Button>
      ) : (
        <Button
          type="button"
          size="sm"
          onClick={handleSend}
          disabled={disabled || !audioBlob}
          className="h-8 gap-1 rounded-full px-3 text-xs shrink-0 bg-primary text-primary-foreground hover:bg-primary/90"
        >
          <Send className="h-3.5 w-3.5 -rotate-45" />
          ارسال ویس
        </Button>
      )}
    </div>
  );
}
