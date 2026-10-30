"use client";

/**
 * AMLAK CRM — Assistant Voice Recorder (Speech-to-Text).
 *
 * Captures microphone audio via MediaRecorder, compresses to opus/webm,
 * and calls the CRM STT API for real estate transcription.
 */

import * as React from "react";
import { CheckIcon, Loader2Icon, MicIcon, XIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { transcribeAudio } from "@/services/assistant-service";

interface VoiceRecorderProps {
  onTranscribed: (text: string) => void;
  disabled?: boolean;
}

export function VoiceRecorder({ onTranscribed, disabled }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = React.useState(false);
  const [isTranscribing, setIsTranscribing] = React.useState(false);
  const [recordingSeconds, setRecordingSeconds] = React.useState(0);

  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const streamRef = React.useRef<MediaStream | null>(null);
  const timerRef = React.useRef<number | null>(null);
  const cancelledRef = React.useRef(false);

  React.useEffect(() => {
    return () => {
      cleanup();
    };
  }, []);

  function cleanup() {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    audioChunksRef.current = [];
  }

  function getSupportedMimeType(): { mimeType: string; format: string } {
    if (typeof MediaRecorder === "undefined") {
      return { mimeType: "", format: "webm" };
    }
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus")) {
      return { mimeType: "audio/webm;codecs=opus", format: "webm" };
    }
    if (MediaRecorder.isTypeSupported("audio/webm")) {
      return { mimeType: "audio/webm", format: "webm" };
    }
    if (MediaRecorder.isTypeSupported("audio/ogg;codecs=opus")) {
      return { mimeType: "audio/ogg;codecs=opus", format: "ogg" };
    }
    if (MediaRecorder.isTypeSupported("audio/mp4")) {
      return { mimeType: "audio/mp4", format: "mp4" };
    }
    return { mimeType: "", format: "webm" };
  }

  async function startRecording() {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("مرورگر شما از ضبط صدا پشتیبانی نمی‌کند");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      streamRef.current = stream;
      audioChunksRef.current = [];
      cancelledRef.current = false;

      const { mimeType, format } = getSupportedMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 })
        : new MediaRecorder(stream);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (cancelledRef.current) {
          cleanup();
          setIsRecording(false);
          setRecordingSeconds(0);
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, {
          type: mimeType || "audio/webm",
        });

        cleanup();
        setIsRecording(false);
        setRecordingSeconds(0);

        if (audioBlob.size < 500) {
          toast.warning("صدایی ضبط نشد؛ لطفاً دوباره صحبت کنید");
          return;
        }

        await processAudio(audioBlob, format);
      };

      recorder.start(250); // collect chunks every 250ms
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
      setRecordingSeconds(0);

      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => {
          if (prev >= 60) {
            // Cap at 60s max per voice prompt
            stopRecording();
            return 60;
          }
          return prev + 1;
        });
      }, 1000);
    } catch (err) {
      cleanup();
      setIsRecording(false);
      toast.error(
        err instanceof Error && err.name === "NotAllowedError"
          ? "دسترسی به میکروفون داده نشد. لطفاً در تنظیمات مرورگر اجازه دهید."
          : "خطا در شروع ضبط صدا",
      );
    }
  }

  function stopRecording() {
    cancelledRef.current = false;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  }

  function cancelRecording() {
    cancelledRef.current = true;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    cleanup();
    setIsRecording(false);
    setRecordingSeconds(0);
  }

  async function processAudio(blob: Blob, format: string) {
    setIsTranscribing(true);
    try {
      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = "";
      const len = bytes.byteLength;
      for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const audioBase64 = btoa(binary);

      const res = await transcribeAudio(audioBase64, format);
      const transcribed = res.text.trim();
      if (!transcribed) {
        toast.info("متنی از صدا تشخیص داده نشد");
        return;
      }
      onTranscribed(transcribed);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تبدیل صدا به متن ناموفق بود");
    } finally {
      setIsTranscribing(false);
    }
  }

  const formatTimer = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainder = secs % 60;
    return `${mins.toString().padStart(2, "0")}:${remainder.toString().padStart(2, "0")}`;
  };

  if (isRecording) {
    return (
      <div className="flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/10 px-2 py-1 text-xs text-red-600 dark:text-red-400">
        <span className="relative flex size-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
          <span className="relative inline-flex size-2 rounded-full bg-red-500" />
        </span>
        <span className="font-mono text-xs font-medium">{formatTimer(recordingSeconds)}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={stopRecording}
          className="size-6 text-emerald-600 hover:bg-emerald-500/20 hover:text-emerald-700 dark:text-emerald-400"
          title="تأیید و تبدیل به متن"
          aria-label="تأیید و تبدیل به متن"
        >
          <CheckIcon className="size-3.5" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={cancelRecording}
          className="size-6 text-red-600 hover:bg-red-500/20 hover:text-red-700 dark:text-red-400"
          title="لغو ضبط"
          aria-label="لغو ضبط"
        >
          <XIcon className="size-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled || isTranscribing}
      onClick={() => void startRecording()}
      title={isTranscribing ? "در حال تبدیل گفتار به متن…" : "ضبط ویس (تبدیل به متن)"}
      aria-label="ضبط ویس"
      className="size-10 shrink-0 text-muted-foreground transition-colors hover:text-foreground"
    >
      {isTranscribing ? (
        <Loader2Icon className="size-4 animate-spin text-primary" />
      ) : (
        <MicIcon className="size-4" />
      )}
    </Button>
  );
}
