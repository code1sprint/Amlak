from __future__ import annotations

import json
import logging
from typing import Any

from app.openrouter import chat_json
from app.schemas import KPIBriefRequest, KPIBriefResponse
from app.settings import Settings

log = logging.getLogger("amlak.ai.brief")

TITLE_MAX = 80
BODY_MAX = 280

SYSTEM_PROMPT = """تو دستیار بریف صبحگاهی برای مدیر آژانس املاک ایرانی هستی.
فقط روی اعداد KPI که در ورودی آمده روایت بنویس؛ هیچ متریک جدیدی حساب نکن و عدد اختراع نکن.
خروجی فقط JSON با این شکل:
{"title":"...","body":"..."}
قوانین:
- مثل یک بریف کوتاه مدیریتی بنویس (نه فهرست خشک شاخص‌ها): لحن جلسه صبح، جمله‌های روان.
- حتماً عبارت «هوش مصنوعی» را در title یا body بگنجان (مثلاً عنوان «بریف صبح هوش مصنوعی» یا جمله‌ای مثل «خلاصه با هوش مصنوعی…»).
- title کوتاه فارسی (حداکثر حدود ۸۰ نویسه)، مناسب inbox.
- body دو تا چهار جمله فارسی روان؛ فقط به نرخ پاسخ، تبدیل، معاملات بسته‌شده، پیگیری به‌موقع اشاره کن اگر در داده هست.
- اگر sampleSize صفر یا داده کم است، با احتیاط بگو و اغراق نکن.
- واحد پول را «ریال» نگه دار اگر volumeRial آمده.
- هیچ توصیهٔ حقوقی/مالی خارج از داده نده.
"""


async def generate_kpi_brief(settings: Settings, req: KPIBriefRequest) -> KPIBriefResponse:
    payload = {
        "kpi": slim_kpi_for_prompt(req.kpi),
        "locale": req.locale or "fa",
        "instruction": "Write a short Persian morning manager brief from these precomputed KPIs. Must include «هوش مصنوعی» in title or body.",
    }
    parsed, model = await chat_json(
        settings,
        system=SYSTEM_PROMPT,
        user=json.dumps(payload, ensure_ascii=False),
    )
    title, body = normalize_brief(parsed)
    return KPIBriefResponse(title=title, body=body, model=model, engine="llm_v1")


def slim_kpi_for_prompt(kpi: dict[str, Any]) -> dict[str, Any]:
    """Drop per-consultant breakdowns to keep the prompt small; keep org aggregates."""
    if not isinstance(kpi, dict):
        return {}
    out = dict(kpi)
    out.pop("activitiesByConsultant", None)
    props = out.get("propertiesRegistered")
    if isinstance(props, dict):
        props = dict(props)
        props.pop("byConsultant", None)
        out["propertiesRegistered"] = props
    closed = out.get("closedDeals")
    if isinstance(closed, dict):
        closed = dict(closed)
        closed.pop("byConsultant", None)
        out["closedDeals"] = closed
    return out


def normalize_brief(parsed: Any) -> tuple[str, str]:
    """Extract and clamp title/body from LLM JSON (or dict-like)."""
    if not isinstance(parsed, dict):
        raise RuntimeError("LLM brief is not a JSON object")
    title = _clamp(str(parsed.get("title") or "").strip(), TITLE_MAX)
    body = _clamp(str(parsed.get("body") or "").strip(), BODY_MAX)
    if not title:
        title = "بریف صبح هوش مصنوعی"
    if not body:
        raise RuntimeError("LLM brief body is empty")
    return title, body


def _clamp(s: str, n: int) -> str:
    if n <= 0 or len(s) <= n:
        return s
    if n <= 1:
        return s[:n]
    return s[: n - 1].rstrip() + "…"
