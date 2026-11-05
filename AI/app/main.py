from __future__ import annotations

import logging

from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse

from app.activity import analyze_activity_outcome, generate_pre_call_briefing, prioritize_workbench
from app.assistant import assistant_turn
from app.brief import generate_kpi_brief
from app.embed import embed_texts
from app.explain import explain_matches
from app.usage import get_avalai_credit, get_avalai_summary, get_avalai_transactions
from app.schemas import (
    ActivityAnalyzeRequest,
    ActivityAnalyzeResponse,
    AICreditResponse,
    AISummaryResponse,
    AITransactionsResponse,
    AssistantTurnRequest,
    AssistantTurnResponse,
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
        extras={"chatModels": s.chat_model_chain()},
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


@app.get("/v1/usage/credit", response_model=AICreditResponse)
async def usage_credit_endpoint(refresh: bool = False) -> AICreditResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    try:
        return await get_avalai_credit(s, force_refresh=refresh)
    except Exception as exc:  # noqa: BLE001
        log.exception("get_avalai_credit failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.get("/v1/usage/summary", response_model=AISummaryResponse)
async def usage_summary_endpoint(
    hours_ago: int | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    group_by: str = "model",
    refresh: bool = False,
) -> AISummaryResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    try:
        return await get_avalai_summary(
            s,
            hours_ago=hours_ago,
            start_date=start_date,
            end_date=end_date,
            group_by=group_by,
            force_refresh=refresh,
        )
    except Exception as exc:  # noqa: BLE001
        log.exception("get_avalai_summary failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc


@app.get("/v1/usage/transactions", response_model=AITransactionsResponse)
async def usage_transactions_endpoint(
    hours_ago: int | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    page: int = 1,
    page_size: int = 50,
    model: str | None = None,
    status_code: int | None = None,
    refresh: bool = False,
) -> AITransactionsResponse:
    s = get_settings()
    if not s.is_configured:
        raise HTTPException(status_code=503, detail="AVALAI_API_KEY not configured")
    try:
        return await get_avalai_transactions(
            s,
            hours_ago=hours_ago,
            start_date=start_date,
            end_date=end_date,
            page=page,
            page_size=page_size,
            model=model,
            status_code=status_code,
            force_refresh=refresh,
        )
    except Exception as exc:  # noqa: BLE001
        log.exception("get_avalai_transactions failed")
        raise HTTPException(status_code=502, detail=str(exc)) from exc






@app.exception_handler(HTTPException)
async def http_exc_handler(_, exc: HTTPException):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})
