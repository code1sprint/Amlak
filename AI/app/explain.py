from __future__ import annotations

import json
import logging

from app.openrouter import chat_json
from app.schemas import (
    CandidateIn,
    ExplainRequest,
    ExplainResponse,
    ExplainedCandidate,
)
from app.settings import Settings

log = logging.getLogger("amlak.ai.explain")

SYSTEM_PROMPT = """تو دستیار تطابق فایل املاک برای مشاور ایرانی هستی.
فقط روی همان کاندیدهایی که در ورودی آمده‌اند کار کن؛ هیچ propertyId جدیدی اضافه نکن و هیچ‌کدام را حذف نکن.
می‌توانی ترتیب را برای مشاور بهتر کنی و reasons / cautions فارسی کوتاه بنویسی.
خروجی فقط JSON با این شکل:
{"candidates":[{"propertyId":"...","reasons":["..."],"cautions":["..."]}]}
قوانین:
- reasons حداکثر ۳ مورد کوتاه و واقعی بر اساس فیلدهای ساخت‌یافته (محله، بودجه، نوع، متراژ، خواب).
- cautions اختیاری؛ اگر شک داری یا ریسک هست (مثلاً بودجه لب مرز) بنویس؛ در غیر این صورت [].
- محله یا ویژگی‌ای که در داده نیست اختراع نکن (بدون hallucination).
- موبایل/نام مالک در داده نیست و نباید حدس بزنی.
"""


async def explain_matches(settings: Settings, req: ExplainRequest) -> ExplainResponse:
    if not req.candidates:
        return ExplainResponse(candidates=[], model="", engine="llm_v1")

    allowed = {c.propertyId: c for c in req.candidates}
    user_payload = {
        "lead": req.lead.model_dump(exclude_none=True),
        "candidates": [c.model_dump() for c in req.candidates],
        "instruction": "Reorder the same propertyIds if helpful; keep the full set.",
    }
    parsed, model = await chat_json(
        settings,
        system=SYSTEM_PROMPT,
        user=json.dumps(user_payload, ensure_ascii=False),
    )
    explained = merge_llm_output(allowed, parsed)
    return ExplainResponse(candidates=explained, model=model, engine="llm_v1")


def merge_llm_output(
    allowed: dict[str, CandidateIn],
    parsed: dict,
) -> list[ExplainedCandidate]:
    """Apply LLM order/reasons only within the hard-filtered ID set."""
    raw_list = parsed.get("candidates") if isinstance(parsed, dict) else None
    if not isinstance(raw_list, list):
        raw_list = []

    by_id: dict[str, ExplainedCandidate] = {}
    order: list[str] = []
    for item in raw_list:
        if not isinstance(item, dict):
            continue
        pid = str(item.get("propertyId") or "").strip()
        if not pid or pid not in allowed or pid in by_id:
            continue
        reasons = _str_list(item.get("reasons"))
        cautions = _str_list(item.get("cautions"))
        if not reasons:
            reasons = list(allowed[pid].reasons)
        by_id[pid] = ExplainedCandidate(
            propertyId=pid,
            reasons=reasons[:5],
            cautions=cautions[:5],
        )
        order.append(pid)

    # Append any missing hard-filter IDs (preserve original relative order).
    for pid, src in allowed.items():
        if pid in by_id:
            continue
        by_id[pid] = ExplainedCandidate(
            propertyId=pid,
            reasons=list(src.reasons)[:5],
            cautions=[],
        )
        order.append(pid)

    return [by_id[pid] for pid in order if pid in by_id]


def _str_list(v) -> list[str]:
    if not isinstance(v, list):
        return []
    out: list[str] = []
    for x in v:
        s = str(x).strip()
        if s:
            out.append(s)
    return out
