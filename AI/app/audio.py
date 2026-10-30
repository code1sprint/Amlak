"""Audio services (STT: Speech-to-Text, TTS: Text-to-Speech) via AvalAI.

Features:
- STT with real-estate domain prompt enhancement and model fallback chain
  (e.g. groq.whisper-large-v3-turbo -> whisper-1)
- TTS with voice selection and model fallback chain (e.g. tts-1 -> gpt-audio-mini)
"""

from __future__ import annotations

import logging
import re
from typing import Any

from openai import AsyncOpenAI

from app.settings import Settings

log = logging.getLogger("amlak.ai.audio")

# Priming prompt to ensure Whisper correctly transcribes Persian real estate vocabulary,
# units, amenities, and common neighborhood names.
REAL_ESTATE_STT_PROMPT = (
    "املاک، رهن و اجاره، خرید و فروش، آپارتمان، ویلا، کلنگی، متراژ، سند تک‌برگ، "
    "کارشناسان، عالی‌قاپو، حافظ، سعدی، شهرک آزادی، سعادت‌آباد، نیاوران، تهرانپارس، "
    "مشاور، کمیسیون، قرارداد، لید، مشتری، طبقه، خوابه، آسانسور، پارکینگ، انباری، بالکن"
)

# Phonetic corrections and diacritics mapping for Persian Real Estate terms to eliminate
# mispronunciations (e.g. preventing "رهن" from sounding like "رَهِن", or "ملک" like "مَلِک").
PERSIAN_REAL_ESTATE_DIACRITICS: list[tuple[re.Pattern[str], str]] = [
    # ملک و مشتقات
    (re.compile(r"\bملک\b"), "مِلک"),
    (re.compile(r"\bملکی\b"), "مِلکی"),
    (re.compile(r"\bملک‌ها\b"), "مِلک‌ها"),
    (re.compile(r"\bملک ها\b"), "مِلک‌ها"),
    (re.compile(r"\bاملاک\b"), "اَملاک"),
    # رهن
    (re.compile(r"\bرهن\b"), "رَهْن"),
    (re.compile(r"\bرهنی\b"), "رَهْنی"),
    # اجاره و ودیعه
    (re.compile(r"\bاجاره\b"), "اِجاره"),
    (re.compile(r"\bاجاره‌بها\b"), "اِجاره‌بَها"),
    (re.compile(r"\bاجاره بها\b"), "اِجاره‌بَها"),
    (re.compile(r"\bودیعه\b"), "وَدیعه"),
    # متراژ و انواع ملک
    (re.compile(r"\bمتراژ\b"), "مِتراژ"),
    (re.compile(r"\bکلنگی\b"), "کُلنگی"),
    (re.compile(r"\bمسکونی\b"), "مَسکونی"),
    (re.compile(r"\bتجاری\b"), "تِجاری"),
    (re.compile(r"\bاداری\b"), "اِداری"),
    (re.compile(r"\bآپارتمان\b"), "آپارتِمان"),
    (re.compile(r"\bپنت‌هاوس\b"), "پِنت‌هاوس"),
    (re.compile(r"\bپنت هاوس\b"), "پِنت‌هاوس"),
    (re.compile(r"\bسوئیت\b"), "سوییت"),
    # مشخصات و امکانات
    (re.compile(r"\bمستر\b"), "مَستِر"),
    (re.compile(r"\bبالکن\b"), "بالکُن"),
    (re.compile(r"\bانباری\b"), "اَنباری"),
    (re.compile(r"\bآسانسور\b"), "آسانسُر"),
    (re.compile(r"\bخوابه\b"), "خوابِه"),
    (re.compile(r"\bطبقه\b"), "طَبَقه"),
    (re.compile(r"\bواحد\b"), "واحِد"),
    (re.compile(r"\bتک‌برگ\b"), "تَک‌برگ"),
    (re.compile(r"\bتک برگ\b"), "تَک‌برگ"),
    (re.compile(r"\bمشاع\b"), "مُشاع"),
    # قرارداد و اشخاص
    (re.compile(r"\bقرارداد\b"), "قرار داد"),
    (re.compile(r"\bقولنامه\b"), "قول‌نامه"),
    (re.compile(r"\bمشاور\b"), "مُشاوِر"),
    (re.compile(r"\bمشاوران\b"), "مُشاوِران"),
    (re.compile(r"\bکمیسیون\b"), "کُمیسیون"),
    (re.compile(r"\bمستاجر\b"), "مُستأجِر"),
    (re.compile(r"\bمستأجر\b"), "مُستأجِر"),
    (re.compile(r"\bموجر\b"), "موجِر"),
    (re.compile(r"\bفروشنده\b"), "فروشَنده"),
    (re.compile(r"\bخریدار\b"), "خریدار"),
    (re.compile(r"\bمعامله\b"), "مُعامِله"),
    (re.compile(r"\bپیش‌فروش\b"), "پیش فروش"),
    (re.compile(r"\bسند\b"), "سَنَد"),
    (re.compile(r"\bمتقاضی\b"), "مُتَقاضی"),
    (re.compile(r"\bجلسه\b"), "جَلَسه"),
    (re.compile(r"\bتماس\b"), "تَماس"),
    (re.compile(r"\bپیگیری\b"), "پِیگیری"),
    # مناطق
    (re.compile(r"\bسعادت‌آباد\b"), "سعادت آباد"),
    (re.compile(r"\bنیاوران\b"), "نیاوَران"),
    (re.compile(r"\bفرمانیه\b"), "فَرمانیه"),
    (re.compile(r"\bولنجک\b"), "وِلِنجَک"),
    (re.compile(r"\bتهرانپارس\b"), "تهران‌پارس"),
    (re.compile(r"\bعالی‌قاپو\b"), "عالی قاپو"),
]


def apply_persian_tts_diacritics(text: str) -> str:
    """Apply phonetic corrections and short vowel diacritics for Persian TTS."""
    res = text
    for pattern, repl in PERSIAN_REAL_ESTATE_DIACRITICS:
        res = pattern.sub(repl, res)
    return res


def prepare_text_for_speech(raw: str, max_chars: int = 700) -> str:
    """Clean markdown artifacts, code, tables and apply Persian diacritics for low-latency TTS."""
    # Strip think tags
    t = re.sub(r"<think>[\s\S]*?</think>", "", raw, flags=re.IGNORECASE)
    # Strip HTML tags
    t = re.sub(r"<[^>]+>", "", t)
    # Strip code blocks
    t = re.sub(r"```[\s\S]*?```", "", t)
    # Strip markdown table rows (e.g. | col | col |)
    t = re.sub(r"\|[^\n]+\|", "", t)
    # Strip markdown images and links [text](url) -> text
    t = re.sub(r"!\[[^\]]*\]\([^)]+\)", "", t)
    t = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", t)
    # Strip markdown headers, bold, italics, code marks
    t = re.sub(r"[#*_`~]+", " ", t)
    # Collapse multiple whitespaces
    t = re.sub(r"[ \t]+", " ", t)
    t = re.sub(r"\n{2,}", "\n", t).strip()

    if len(t) <= max_chars:
        return apply_persian_tts_diacritics(t)

    # Truncate at natural punctuation
    cut = t[:max_chars]
    for punct in ["\n", ".", "!", "؟", "؛", "،"]:
        pos = cut.rfind(punct)
        if pos > int(max_chars * 0.6):
            return apply_persian_tts_diacritics(cut[: pos + 1].strip())

    return apply_persian_tts_diacritics(cut.strip() + "…")


async def transcribe_audio(
    settings: Settings,
    *,
    audio_bytes: bytes,
    filename: str = "audio.webm",
    content_type: str = "audio/webm",
    prompt: str | None = None,
    language: str = "fa",
    model_override: str | None = None,
) -> tuple[str, str]:
    """Transcribe audio bytes to text with model fallback.

    Returns:
        (transcribed_text, model_used)
    """
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    if not audio_bytes:
        raise ValueError("Audio data is empty")

    models = [model_override.strip()] if (model_override and model_override.strip()) else settings.stt_model_chain()
    if not models:
        models = ["groq.whisper-large-v3-turbo", "whisper-1"]

    effective_prompt = (prompt.strip() if prompt and prompt.strip() else REAL_ESTATE_STT_PROMPT)

    client = AsyncOpenAI(
        api_key=key,
        base_url=settings.avalai_base_url.rstrip("/"),
        timeout=settings.ai_audio_timeout_sec,
        max_retries=0,
    )

    last_err: Exception | None = None
    for model in models:
        try:
            log.info("Attempting STT with model=%s (size=%d bytes, lang=%s)", model, len(audio_bytes), language)
            file_tuple = (filename, audio_bytes, content_type)
            res = await client.audio.transcriptions.create(
                model=model,
                file=file_tuple,
                language=language or "fa",
                prompt=effective_prompt,
                temperature=0.0,
            )
            text = getattr(res, "text", "") or ""
            return text.strip(), model
        except Exception as exc:  # noqa: BLE001
            log.warning("STT failed on model %s: %s", model, exc)
            last_err = exc

    raise RuntimeError(f"All STT models failed: {last_err}") from last_err


async def synthesize_speech(
    settings: Settings,
    *,
    text: str,
    voice: str | None = None,
    model_override: str | None = None,
    response_format: str = "mp3",
) -> tuple[bytes, str]:
    """Synthesize text to speech audio bytes with model fallback.

    Returns:
        (audio_bytes, model_used)
    """
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    clean_text = prepare_text_for_speech(text, max_chars=600)
    if not clean_text:
        raise ValueError("Text to synthesize cannot be empty")

    models = [model_override.strip()] if (model_override and model_override.strip()) else settings.tts_model_chain()
    if not models:
        models = ["tts-1", "tts-1-hd"]

    effective_voice = (voice.strip() if voice and voice.strip() else settings.avalai_tts_voice) or "alloy"

    per_model_timeout = float(settings.ai_audio_timeout_sec)

    client = AsyncOpenAI(
        api_key=key,
        base_url=settings.avalai_base_url.rstrip("/"),
        timeout=per_model_timeout,
        max_retries=0,
    )

    last_err: Exception | None = None
    for model in models:
        try:
            log.info(
                "Attempting TTS with model=%s, voice=%s, format=%s, len=%d chars",
                model,
                effective_voice,
                response_format,
                len(clean_text),
            )
            res = await client.audio.speech.create(
                model=model,
                voice=effective_voice,
                input=clean_text,
                response_format=response_format,  # type: ignore[arg-type]
            )
            # OpenAI python SDK response object has .content or .aread()
            if hasattr(res, "aread"):
                content = await res.aread()
            elif hasattr(res, "read"):
                content = res.read()
            elif hasattr(res, "content"):
                content = res.content
            else:
                content = bytes(res)

            return content, model
        except Exception as exc:  # noqa: BLE001
            log.warning("TTS failed on model %s: %s", model, exc)
            last_err = exc

    raise RuntimeError(f"All TTS models failed: {last_err}") from last_err
