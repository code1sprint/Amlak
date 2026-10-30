from __future__ import annotations

import base64
import logging

from fastapi import FastAPI, HTTPException, Request, Response
from fastapi.responses import JSONResponse

from app.activity import analyze_activity_outcome, generate_pre_call_briefing, prioritize_workbench
from app.assistant import assistant_turn
from app.audio import synthesize_speech, transcribe_audio
from app.brief import generate_kpi_brief
from app.embed import embed_texts
from app.explain import explain_matches
from app.schemas import (
    ActivityAnalyzeRequest,
    ActivityAnalyzeResponse,
    AssistantTurnRequest,
    AssistantTurnResponse,
    AudioSpeechRequest,
    AudioSpeechResponse,
    AudioTranscribeRequest,
    AudioTranscribeResponse,
    EmbedRequest,
    EmbedResponse,
    ExplainRequest,
    ExplainResponse,
    HealthResponse,
    KPIBriefRequest,
    KPIBriefResponse,
    PreCallBriefingRequest,
    PreCallBriefingResponse,
    WorkbenchPrioritizeRequest,
    WorkbenchPrioritizeResponse,
)
from app.settings import get_settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("amlak.ai")

app = FastAPI(
    title="AMLAK Match AI",
    version="1.2.0",
    description="Sidecar for match explain/embed, KPI brief, and staff assistant via AvalAI.",
)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    s = get_settings()
    configured = s.is_configured
    return HealthResponse(
        status="ok",
        avalaiConfigured=configured,
        models=s.model_chain(),
        embedModel=s.avalai_embed_model,
        extras={
            "chatModels": s.chat_model_chain(),
            "sttModels": s.stt_model_chain(),
            "ttsModels": s.tts_model_chain(),
            "ttsVoice": s.avalai_tts_voice,
        },
    )


@app.post("/v1/match/explain", response_model=ExplainResponse)
async def match_explain(req: ExplainRequest) -> ExplainResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    if len(req.candidates) > 50:
        raise HTTPException(status_code=400, detail="too many candidates (max 50)")
    try:
        return await explain_matches(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("explain failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/embed", response_model=EmbedResponse)
async def embed(req: EmbedRequest) -> EmbedResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    if len(req.texts) == 0:
        return EmbedResponse(vectors=[], model=s.avalai_embed_model)
    if len(req.texts) > 32:
        raise HTTPException(status_code=400, detail="too many texts (max 32)")
    try:
        vectors, model = await embed_texts(s, req.texts)
        return EmbedResponse(vectors=vectors, model=model)
    except Exception as exc:  # noqa: BLE001
        log.exception("embed failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/kpi/brief", response_model=KPIBriefResponse)
async def kpi_brief(req: KPIBriefRequest) -> KPIBriefResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    if not req.kpi:
        raise HTTPException(status_code=400, detail="kpi payload required")
    try:
        return await generate_kpi_brief(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("kpi brief failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/assistant/turn", response_model=AssistantTurnResponse)
async def assistant_turn_endpoint(req: AssistantTurnRequest) -> AssistantTurnResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    if not req.messages:
        raise HTTPException(status_code=400, detail="messages required")
    try:
        return await assistant_turn(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("assistant turn failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/activity/analyze-note", response_model=ActivityAnalyzeResponse)
async def activity_analyze_note_endpoint(req: ActivityAnalyzeRequest) -> ActivityAnalyzeResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    if not req.rawNote or not req.rawNote.strip():
        raise HTTPException(status_code=400, detail="rawNote is required")
    try:
        return await analyze_activity_outcome(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("activity analyze note failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/activity/prioritize-workbench", response_model=WorkbenchPrioritizeResponse)
async def activity_prioritize_workbench_endpoint(req: WorkbenchPrioritizeRequest) -> WorkbenchPrioritizeResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    try:
        return await prioritize_workbench(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("workbench prioritize failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/activity/pre-call-briefing", response_model=PreCallBriefingResponse)
async def activity_pre_call_briefing_endpoint(req: PreCallBriefingRequest) -> PreCallBriefingResponse:
    s = get_settings()
    try:
        return await generate_pre_call_briefing(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("pre-call briefing failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc





@app.post("/v1/audio/transcribe", response_model=AudioTranscribeResponse)
async def audio_transcribe_endpoint(request: Request) -> AudioTranscribeResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")

    content_type = request.headers.get("content-type", "").lower()
    audio_bytes: bytes = b""
    filename = "audio.webm"
    prompt: str | None = None
    language = "fa"
    model_override: str | None = None

    if "application/json" in content_type:
        try:
            data = await request.json()
            req = AudioTranscribeRequest(**data)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"invalid JSON payload: {exc}") from exc

        if not req.audioBase64:
            raise HTTPException(status_code=400, detail="audioBase64 is required")
        try:
            audio_bytes = base64.b64decode(req.audioBase64)
        except Exception as exc:
            raise HTTPException(status_code=400, detail=f"invalid base64: {exc}") from exc

        fmt = req.format.lstrip(".").lower()
        filename = f"audio.{fmt or 'webm'}"
        prompt = req.prompt
        language = req.language
    else:
        audio_bytes = await request.body()
        if not audio_bytes:
            raise HTTPException(status_code=400, detail="Audio body is empty")
        prompt = request.query_params.get("prompt")
        language = request.query_params.get("language", "fa")
        model_override = request.query_params.get("model")
        if "audio/mp3" in content_type or "audio/mpeg" in content_type:
            filename = "audio.mp3"
        elif "audio/wav" in content_type:
            filename = "audio.wav"
        elif "audio/ogg" in content_type:
            filename = "audio.ogg"
        else:
            filename = "audio.webm"

    try:
        text, model = await transcribe_audio(
            s,
            audio_bytes=audio_bytes,
            filename=filename,
            content_type=content_type if content_type else "audio/webm",
            prompt=prompt,
            language=language,
            model_override=model_override,
        )
        return AudioTranscribeResponse(text=text, model=model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        log.exception("audio transcribe failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.post("/v1/audio/speech")
async def audio_speech_endpoint(request: Request, req: AudioSpeechRequest):
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")

    if not req.text.strip():
        raise HTTPException(status_code=400, detail="text is required")

    accept = request.headers.get("accept", "").lower()
    stream_mode = "audio/" in accept or request.query_params.get("stream") == "true"

    try:
        audio_bytes, model = await synthesize_speech(
            s,
            text=req.text,
            voice=req.voice,
            model_override=req.model,
            response_format=req.responseFormat or "mp3",
        )
        if stream_mode:
            return Response(
                content=audio_bytes,
                media_type=f"audio/{req.responseFormat or 'mpeg'}",
                headers={"X-Model-Used": model},
            )
        b64 = base64.b64encode(audio_bytes).decode("ascii")
        return AudioSpeechResponse(audioBase64=b64, format=req.responseFormat or "mp3", model=model)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:  # noqa: BLE001
        log.exception("audio speech failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.exception_handler(HTTPException)
async def http_exc_handler(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
