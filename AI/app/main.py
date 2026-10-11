from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse

from app.assistant import assistant_turn
from app.brief import generate_kpi_brief
from app.embed import embed_texts
from app.explain import explain_matches
from app.schemas import (
    AssistantTurnRequest,
    AssistantTurnResponse,
    EmbedRequest,
    EmbedResponse,
    ExplainRequest,
    ExplainResponse,
    HealthResponse,
    KPIBriefRequest,
    KPIBriefResponse,
)
from app.settings import get_settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
log = logging.getLogger("amlak.ai")

app = FastAPI(
    title="AMLAK Match AI",
    version="1.1.0",
    description="Sidecar for match explain/embed, KPI brief, and staff assistant via OpenRouter.",
)


@app.get("/health", response_model=HealthResponse)
async def health() -> HealthResponse:
    s = get_settings()
    return HealthResponse(
        status="ok",
        openrouterConfigured=bool((s.openrouter_api_key or "").strip()),
        models=s.model_chain(),
        embedModel=s.openrouter_embed_model,
        extras={"chatModels": s.chat_model_chain()},
    )


@app.post("/v1/match/explain", response_model=ExplainResponse)
async def match_explain(req: ExplainRequest) -> ExplainResponse:
    s = get_settings()
    if not (s.openrouter_api_key or "").strip():
        raise HTTPException(status_code=503, detail="OPENROUTER_API_KEY not configured")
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
    if not (s.openrouter_api_key or "").strip():
        raise HTTPException(status_code=503, detail="OPENROUTER_API_KEY not configured")
    if len(req.texts) == 0:
        return EmbedResponse(vectors=[], model=s.openrouter_embed_model)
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
    if not (s.openrouter_api_key or "").strip():
        raise HTTPException(status_code=503, detail="OPENROUTER_API_KEY not configured")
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
    if not (s.openrouter_api_key or "").strip():
        raise HTTPException(status_code=503, detail="OPENROUTER_API_KEY not configured")
    if not req.messages:
        raise HTTPException(status_code=400, detail="messages required")
    try:
        return await assistant_turn(s, req)
    except Exception as exc:  # noqa: BLE001
        log.exception("assistant turn failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.exception_handler(HTTPException)
async def http_exc_handler(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
