"""Unit tests for STT and TTS audio services and endpoints."""

from __future__ import annotations

import base64
from unittest.mock import AsyncMock, MagicMock, patch

import pytest
from fastapi.testclient import TestClient

from app.audio import (
    apply_persian_tts_diacritics,
    prepare_text_for_speech,
    synthesize_speech,
    transcribe_audio,
)
from app.main import app
from app.settings import Settings


@pytest.fixture
def test_settings() -> Settings:
    return Settings(
        AVALAI_API_KEY="test-key-123",
        AVALAI_BASE_URL="https://api.avalai.ir/v1",
        AVALAI_STT_MODEL="groq.whisper-large-v3-turbo",
        AVALAI_STT_FALLBACK_MODELS="whisper-1",
        AVALAI_TTS_MODEL="eleven_flash_v2_5",
        AVALAI_TTS_FALLBACK_MODELS="eleven_multilingual_v2,tts-1",
        AVALAI_TTS_VOICE="alloy",
    )


@pytest.mark.asyncio
async def test_transcribe_audio_success(test_settings: Settings):
    mock_resp = MagicMock()
    mock_resp.text = "یک خانه دو خوابه در نیاوران"

    with patch("app.audio.AsyncOpenAI") as mock_openai_cls:
        client_mock = MagicMock()
        client_mock.audio.transcriptions.create = AsyncMock(return_value=mock_resp)
        mock_openai_cls.return_value = client_mock

        text, model = await transcribe_audio(
            test_settings,
            audio_bytes=b"fake-audio-binary-data",
            filename="test.webm",
        )

        assert text == "یک خانه دو خوابه در نیاوران"
        assert model == "groq.whisper-large-v3-turbo"
        client_mock.audio.transcriptions.create.assert_called_once()


@pytest.mark.asyncio
async def test_transcribe_audio_fallback(test_settings: Settings):
    mock_resp = MagicMock()
    mock_resp.text = "فروش آپارتمان در سعادت آباد"

    with patch("app.audio.AsyncOpenAI") as mock_openai_cls:
        client_mock = MagicMock()
        # First model fails, second model succeeds
        client_mock.audio.transcriptions.create = AsyncMock(
            side_effect=[Exception("Groq rate limit"), mock_resp]
        )
        mock_openai_cls.return_value = client_mock

        text, model = await transcribe_audio(
            test_settings,
            audio_bytes=b"fake-audio-bytes",
        )

        assert text == "فروش آپارتمان در سعادت آباد"
        assert model == "whisper-1"
        assert client_mock.audio.transcriptions.create.call_count == 2


@pytest.mark.asyncio
async def test_transcribe_audio_empty_bytes(test_settings: Settings):
    with pytest.raises(ValueError, match="Audio data is empty"):
        await transcribe_audio(test_settings, audio_bytes=b"")


@pytest.mark.asyncio
async def test_synthesize_speech_success(test_settings: Settings):
    mock_resp = MagicMock()
    mock_resp.content = b"fake-mp3-bytes"
    # Ensure hasattr checks work
    del mock_resp.aread
    del mock_resp.read

    with patch("app.audio.AsyncOpenAI") as mock_openai_cls:
        client_mock = MagicMock()
        client_mock.audio.speech.create = AsyncMock(return_value=mock_resp)
        mock_openai_cls.return_value = client_mock

        audio_bytes, model = await synthesize_speech(
            test_settings,
            text="سلام، روز شما بخیر",
            voice="alloy",
        )

        assert audio_bytes == b"fake-mp3-bytes"
        assert model == "eleven_flash_v2_5"
        client_mock.audio.speech.create.assert_called_once()


@pytest.mark.asyncio
async def test_synthesize_speech_fallback(test_settings: Settings):
    mock_resp = MagicMock()
    mock_resp.content = b"fallback-mp3-bytes"
    del mock_resp.aread
    del mock_resp.read

    with patch("app.audio.AsyncOpenAI") as mock_openai_cls:
        client_mock = MagicMock()
        client_mock.audio.speech.create = AsyncMock(
            side_effect=[Exception("eleven_flash_v2_5 unavailable"), mock_resp]
        )
        mock_openai_cls.return_value = client_mock

        audio_bytes, model = await synthesize_speech(
            test_settings,
            text="سلام",
        )

        assert audio_bytes == b"fallback-mp3-bytes"
        assert model == "eleven_multilingual_v2"
        assert client_mock.audio.speech.create.call_count == 2


def test_api_health_includes_audio(test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        client = TestClient(app)
        resp = client.get("/health")
        assert resp.status_code == 200
        data = resp.json()
        assert "sttModels" in data["extras"]
        assert "ttsModels" in data["extras"]
        assert data["extras"]["ttsVoice"] == "alloy"


def test_api_transcribe_json(test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        with patch("app.main.transcribe_audio", AsyncMock(return_value=("رهن آپارتمان", "whisper-1"))):
            client = TestClient(app)
            b64_audio = base64.b64encode(b"hello-audio").decode("ascii")
            resp = client.post(
                "/v1/audio/transcribe",
                json={"audioBase64": b64_audio, "format": "webm"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["text"] == "رهن آپارتمان"
            assert data["model"] == "whisper-1"


def test_api_transcribe_raw_bytes(test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        with patch("app.main.transcribe_audio", AsyncMock(return_value=("خرید ویلا", "groq.whisper-large-v3-turbo"))):
            client = TestClient(app)
            resp = client.post(
                "/v1/audio/transcribe",
                content=b"raw-binary-audio-data",
                headers={"Content-Type": "audio/webm"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["text"] == "خرید ویلا"
            assert data["model"] == "groq.whisper-large-v3-turbo"


def test_api_speech_json(test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        with patch("app.main.synthesize_speech", AsyncMock(return_value=(b"generated-audio", "tts-1"))):
            client = TestClient(app)
            resp = client.post(
                "/v1/audio/speech",
                json={"text": "پاسخ دستیار املاک"},
            )
            assert resp.status_code == 200
            data = resp.json()
            assert data["format"] == "mp3"
            assert data["model"] == "tts-1"
            assert base64.b64decode(data["audioBase64"]) == b"generated-audio"


def test_api_speech_stream(test_settings: Settings):
    with patch("app.main.get_settings", return_value=test_settings):
        with patch("app.main.synthesize_speech", AsyncMock(return_value=(b"streamed-audio-bytes", "tts-1"))):
            client = TestClient(app)
            resp = client.post(
                "/v1/audio/speech",
                json={"text": "پاسخ متنی صوتی"},
                headers={"Accept": "audio/mpeg"},
            )
            assert resp.status_code == 200
            assert resp.headers["content-type"] == "audio/mp3" or "audio/mpeg" in resp.headers["content-type"]
            assert resp.content == b"streamed-audio-bytes"
            assert resp.headers["x-model-used"] == "tts-1"


def test_api_audio_unconfigured():
    unconfigured = Settings(AVALAI_API_KEY="")
    with patch("app.main.get_settings", return_value=unconfigured):
        client = TestClient(app)
        resp1 = client.post("/v1/audio/transcribe", json={"audioBase64": "AAA="})
        assert resp1.status_code == 503

        resp2 = client.post("/v1/audio/speech", json={"text": "test"})
        assert resp2.status_code == 503


def test_persian_diacritics_and_cleaning():
    raw = (
        "<think>internal</think>"
        "# عنوان گزارش\n"
        "این ملک برای رهن و اجاره است. متراژ آن ۱۵۰ متر است و مشاور املاک تماس گرفت.\n"
        "| ردیف | مقدار |\n| 1 | تست |\n"
        "[مشاهده فایل](/properties/123)"
    )
    cleaned = prepare_text_for_speech(raw, max_chars=500)
    # Check that think tags, markdown headers, and tables are stripped
    assert "<think>" not in cleaned
    assert "#" not in cleaned
    assert "| 1 |" not in cleaned
    # Check that real estate diacritics are applied
    assert "مِلک" in cleaned
    assert "رَهْن" in cleaned
    assert "اِجاره" in cleaned
    assert "مِتراژ" in cleaned
    assert "مُشاوِر" in cleaned
    assert "اَملاک" in cleaned
