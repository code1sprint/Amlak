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
    avalaiConfigured: bool = False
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


class NextActivitySuggestion(BaseModel):
    shouldSchedule: bool = False
    type: str = "CALL"
    title: str = ""
    suggestedDays: int = 1
    suggestedHour: int | None = None
    reason: str = ""


class ActivityAnalyzeRequest(BaseModel):
    activityType: str = "CALL"
    rawNote: str
    currentLeadStage: str | None = None
    customerName: str | None = None


class ActivityAnalyzeResponse(BaseModel):
    outcome: str
    outcomeNote: str
    suggestedLeadStage: str | None = None
    stageReason: str | None = None
    nextActivity: NextActivitySuggestion | None = None
    model: str = ""
    engine: str = "activity_outcome_v1"


class ActivityItemIn(BaseModel):
    id: str
    type: str = "CALL"
    title: str = ""
    description: str = ""
    scheduledAt: str = ""
    isOverdue: bool = False
    leadId: str | None = None
    leadStage: str | None = None
    customerName: str | None = None
    propertyTitle: str | None = None


class WorkbenchPrioritizeRequest(BaseModel):
    activities: list[ActivityItemIn] = Field(default_factory=list)
    consultantName: str | None = None
    currentTime: str | None = None


class PrioritizedActivityItem(BaseModel):
    activityId: str
    priority: str = "MEDIUM"  # CRITICAL, HIGH, MEDIUM, LOW
    score: int = 50
    reason: str = ""
    suggestedAction: str = ""
    suggestedTimeSlot: str = ""
    suggestedScheduledAt: str | None = None


class DailyTimelineBlock(BaseModel):
    timeSlot: str = ""
    title: str = ""
    activityIds: list[str] = Field(default_factory=list)
    focusDescription: str = ""


class WorkbenchPrioritizeResponse(BaseModel):
    summary: str = ""
    prioritizedActivities: list[PrioritizedActivityItem] = Field(default_factory=list)
    dailyTimeline: list[DailyTimelineBlock] = Field(default_factory=list)
    model: str = ""
    engine: str = "workbench_prioritize_v1"


class BriefingPropertyItem(BaseModel):
    propertyId: str = ""
    code: str = ""
    title: str = ""
    dealType: str = ""
    price: float = 0
    mortgage: float = 0
    rent: float = 0
    district: str = ""
    city: str = ""
    rooms: int = 0
    area: float = 0
    score: int = 0
    reasons: list[str] = Field(default_factory=list)

    @field_validator("reasons", mode="before")
    @classmethod
    def _reasons(cls, v: Any) -> Any:
        return _none_as_list(v)


class BriefingHistoryItem(BaseModel):
    activityId: str = ""
    type: str = "CALL"
    title: str = ""
    outcome: str | None = None
    outcomeNote: str | None = None
    propertyCode: str | None = None
    scheduledAt: str | None = None
    completedAt: str | None = None


class BriefingCustomerInfo(BaseModel):
    id: str = ""
    name: str = ""
    mobile: str = ""
    notes: str = ""


class BriefingLeadInfo(BaseModel):
    id: str = ""
    intent: str = ""
    stage: str = ""
    budgetMin: float | None = None
    budgetMax: float | None = None
    mortgageMax: float | None = None
    rentMax: float | None = None
    propertyTypes: list[str] = Field(default_factory=list)
    preferredAreas: list[str] = Field(default_factory=list)
    areaMin: float | None = None
    areaMax: float | None = None
    roomsMin: int | None = None
    notes: str = ""

    @field_validator("preferredAreas", "propertyTypes", mode="before")
    @classmethod
    def _lists(cls, v: Any) -> Any:
        return _none_as_list(v)


class PreCallBriefingRequest(BaseModel):
    activityId: str = ""
    activityType: str = "CALL"
    activityTitle: str = ""
    activityDescription: str = ""
    scheduledAt: str | None = None
    consultantName: str = ""
    agencyName: str = "املاک پالیز"
    customer: BriefingCustomerInfo | None = None
    lead: BriefingLeadInfo | None = None
    recentHistory: list[BriefingHistoryItem] = Field(default_factory=list)
    matchingProperties: list[BriefingPropertyItem] = Field(default_factory=list)

    @field_validator("recentHistory", "matchingProperties", mode="before")
    @classmethod
    def _lists(cls, v: Any) -> Any:
        return _none_as_list(v)


class CommunicationDrafts(BaseModel):
    visitReminder: str = ""
    postMeetingFollowup: str = ""
    newOptionsPitch: str = ""


class PreCallBriefingResponse(BaseModel):
    threeLineSummary: list[str] = Field(default_factory=list)
    keyTalkingPoints: list[str] = Field(default_factory=list)
    matchedProperties: list[BriefingPropertyItem] = Field(default_factory=list)
    communicationDrafts: CommunicationDrafts = Field(default_factory=CommunicationDrafts)
    model: str = ""
    engine: str = "pre_call_briefing_v1"


# --- AvalAI User / Usage Monitoring Schemas ---


class CreditSourceGrant(BaseModel):
    id: str = ""
    description: str = ""
    amount_irt: str = "0"
    remaining_irt: str = "0"
    end_date: str = ""
    allowed_services: list[str] = Field(default_factory=list)
    scope_details: dict[str, Any] = Field(default_factory=dict)


class CreditSourcePackage(BaseModel):
    id: str = ""
    template_id: str = ""
    name: str = ""
    description: str = ""
    amount_irt: str = "0"
    remaining_irt: str = "0"
    end_date: str = ""
    allowed_services: list[str] = Field(default_factory=list)
    scope_details: dict[str, Any] = Field(default_factory=dict)


class CreditSources(BaseModel):
    grants: list[CreditSourceGrant] = Field(default_factory=list)
    packages: list[CreditSourcePackage] = Field(default_factory=list)


class AICreditResponse(BaseModel):
    limit: float = 0.0
    remaining_irt: float = 0.0
    remaining_unit: float = 0.0
    total_unit: float = 0.0
    exchange_rate: int = 0
    account_tier: int = 0
    credit_sources: CreditSources = Field(default_factory=CreditSources)


class SummaryItem(BaseModel):
    model: str | None = None
    provider: str | None = None
    date: str | None = None
    hour: str | None = None
    count: int = 0
    total_tokens: int = 0
    total_cost_unit: Any = "0"
    total_cost_irt: Any = "0"


class SummaryPeriod(BaseModel):
    start: str = ""
    end: str = ""
    hours: int = 0


class SummaryTotalsCost(BaseModel):
    unit: str = "0"
    paid_unit: str = "0"
    paid_irt: str = "0"
    paid_grant_irt: str = "0"


class SummaryTotalsTokens(BaseModel):
    total: int = 0
    prompt: int = 0
    completion: int = 0
    reasoning: int = 0
    cached: int = 0


class SummaryTotals(BaseModel):
    transactions: int = 0
    tokens: SummaryTotalsTokens = Field(default_factory=SummaryTotalsTokens)
    cost: SummaryTotalsCost = Field(default_factory=SummaryTotalsCost)


class AISummaryResponse(BaseModel):
    summary: list[SummaryItem] = Field(default_factory=list)
    totals: SummaryTotals | None = None
    by_model: list[dict[str, Any]] | None = None
    breakdown: list[dict[str, Any]] | None = None
    period: SummaryPeriod | None = None


class TransactionTokens(BaseModel):
    total: int = 0
    prompt: int = 0
    completion: int = 0
    reasoning: int = 0
    cached: int = 0


class TransactionItem(BaseModel):
    id: str = ""
    created_at: str = ""
    requested_at: str = ""
    model: str = ""
    provider: str = ""
    status_code: int = 200
    stream: bool = False
    tokens: TransactionTokens = Field(default_factory=TransactionTokens)
    safety_identifier: str | None = None


class AITransactionsResponse(BaseModel):
    transactions: list[TransactionItem] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 50
    has_more: bool = False




