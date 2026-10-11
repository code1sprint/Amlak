from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field, field_validator


def _none_as_list(v: Any) -> Any:
    """Coerce JSON null → [] so Go omitempty/nil slices do not 422 the sidecar."""
    return [] if v is None else v


class LeadSummary(BaseModel):
    leadId: str = ""
    intent: str = ""
    preferredAreas: list[str] = Field(default_factory=list)
    propertyTypes: list[str] = Field(default_factory=list)
    budgetMin: float | None = None
    budgetMax: float | None = None
    mortgageMax: float | None = None
    rentMax: float | None = None
    areaMin: float | None = None
    areaMax: float | None = None
    roomsMin: int | None = None
    notes: str = ""

    @field_validator("preferredAreas", "propertyTypes", mode="before")
    @classmethod
    def _lists(cls, v: Any) -> Any:
        return _none_as_list(v)


class CandidateIn(BaseModel):
    propertyId: str
    code: str = ""
    title: str = ""
    dealType: str = ""
    status: str = ""
    price: float = 0
    mortgage: float = 0
    rent: float = 0
    district: str = ""
    city: str = ""
    area: float = 0
    rooms: int = 0
    hasImages: bool = False
    score: int = 0
    reasons: list[str] = Field(default_factory=list)

    @field_validator("reasons", mode="before")
    @classmethod
    def _reasons(cls, v: Any) -> Any:
        return _none_as_list(v)


class ExplainRequest(BaseModel):
    lead: LeadSummary
    candidates: list[CandidateIn] = Field(default_factory=list)


class ExplainedCandidate(BaseModel):
    propertyId: str
    reasons: list[str] = Field(default_factory=list)
    cautions: list[str] = Field(default_factory=list)


class ExplainResponse(BaseModel):
    candidates: list[ExplainedCandidate] = Field(default_factory=list)
    model: str = ""
    engine: str = "llm_v1"


class HealthResponse(BaseModel):
    status: str = "ok"
    openrouterConfigured: bool = False
    models: list[str] = Field(default_factory=list)
    embedModel: str = ""
    extras: dict[str, Any] = Field(default_factory=dict)


class EmbedRequest(BaseModel):
    texts: list[str] = Field(default_factory=list)


class EmbedResponse(BaseModel):
    vectors: list[list[float]] = Field(default_factory=list)
    model: str = ""


class KPIBriefRequest(BaseModel):
    """Precomputed GET /reports/kpi JSON — LLM must not recompute metrics."""

    kpi: dict[str, Any] = Field(default_factory=dict)
    locale: str = "fa"


class KPIBriefResponse(BaseModel):
    title: str = ""
    body: str = ""
    model: str = ""
    engine: str = "llm_v1"


class ChatMessage(BaseModel):
    role: str
    content: str | None = None
    tool_call_id: str | None = Field(default=None, alias="toolCallId")
    name: str | None = None
    tool_calls: list[dict[str, Any]] | None = Field(default=None, alias="toolCalls")

    model_config = {"populate_by_name": True}


class AssistantToolDef(BaseModel):
    type: str = "function"
    function: dict[str, Any] = Field(default_factory=dict)


class AssistantTurnRequest(BaseModel):
    messages: list[ChatMessage] = Field(default_factory=list)
    tools: list[AssistantToolDef] = Field(default_factory=list)
    system: str = ""


class AssistantToolCall(BaseModel):
    id: str = ""
    name: str = ""
    arguments: str = ""


class AssistantTurnResponse(BaseModel):
    role: str = "assistant"
    content: str = ""
    toolCalls: list[AssistantToolCall] = Field(default_factory=list)
    model: str = ""
    engine: str = "assistant_v1"
