from __future__ import annotations

import hashlib
import logging
import time
from datetime import datetime, timezone, timedelta
from typing import Any

import httpx

from app.schemas import (
    AICreditResponse,
    AISummaryResponse,
    AITransactionsResponse,
    SummaryItem,
)
from app.settings import Settings

log = logging.getLogger("amlak.ai.usage")

# In-memory cache: key -> (timestamp, data)
_CACHE: dict[str, tuple[float, Any]] = {}
CREDIT_CACHE_TTL = 120.0  # 2 minutes
SUMMARY_CACHE_TTL = 120.0  # 2 minutes
TX_CACHE_TTL = 60.0  # 1 minute


def _get_from_cache(key: str, ttl: float) -> Any | None:
    cached = _CACHE.get(key)
    if cached is None:
        return None
    created_at, data = cached
    if time.time() - created_at < ttl:
        return data
    _CACHE.pop(key, None)
    return None


def _set_in_cache(key: str, data: Any) -> None:
    _CACHE[key] = (time.time(), data)


def _cache_key_for(prefix: str, api_key: str) -> str:
    key_hash = hashlib.sha256(api_key.strip().encode("utf-8")).hexdigest()[:12]
    return f"{prefix}:{key_hash}"


async def get_avalai_credit(settings: Settings, *, force_refresh: bool = False) -> AICreditResponse:
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    cache_key = _cache_key_for("avalai:credit", key)
    if not force_refresh:
        cached = _get_from_cache(cache_key, CREDIT_CACHE_TTL)
        if cached is not None:
            return cached

    url = f"{settings.avalai_user_base_url.rstrip('/')}/credit"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, headers=headers)
        if resp.status_code == 401:
            raise RuntimeError("AvalAI API Key is unauthorized or invalid")
        if resp.status_code == 429:
            raise RuntimeError("AvalAI User API rate limit exceeded. Please try again in a few moments.")
        resp.raise_for_status()
        raw = resp.json()

    result = AICreditResponse.model_validate(raw)
    _set_in_cache(cache_key, result)
    return result


async def get_avalai_summary(
    settings: Settings,
    *,
    hours_ago: int | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    group_by: str = "model",
    force_refresh: bool = False,
) -> AISummaryResponse:
    gb = "day" if group_by in ("date", "day") else group_by
    params: dict[str, Any] = {"group_by": gb}

    if start_date and end_date:
        params["start_date"] = start_date
        params["end_date"] = end_date
    elif hours_ago is not None and hours_ago > 24:
        days = max(1, hours_ago // 24)
        now_dt = datetime.now(timezone.utc)
        params["start_date"] = (now_dt - timedelta(days=days)).strftime("%Y-%m-%d")
        params["end_date"] = now_dt.strftime("%Y-%m-%d")
    elif hours_ago is not None:
        params["hours_ago"] = min(24, max(1, hours_ago))
    else:
        params["hours_ago"] = 24

    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    cache_key = _cache_key_for(f"avalai:summary:{sorted(params.items())}", key)
    if not force_refresh:
        cached = _get_from_cache(cache_key, SUMMARY_CACHE_TTL)
        if cached is not None:
            return cached

    url = f"{settings.avalai_user_base_url.rstrip('/')}/transactions/summary"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, headers=headers, params=params)
        if resp.status_code == 401:
            raise RuntimeError("AvalAI API Key is unauthorized or invalid")
        if resp.status_code == 429:
            raise RuntimeError("AvalAI User API rate limit exceeded. Please try again in a few moments.")
        resp.raise_for_status()
        raw = resp.json()

    summary_items: list[SummaryItem] = []
    if isinstance(raw.get("summary"), list) and raw["summary"]:
        for item in raw["summary"]:
            summary_items.append(SummaryItem.model_validate(item))

    if isinstance(raw.get("by_model"), list):
        for m in raw["by_model"]:
            tokens = m.get("tokens", 0)
            if isinstance(tokens, dict):
                tokens = tokens.get("total", 0)
            cost_u = str(m.get("cost_unit", "0"))
            summary_items.append(
                SummaryItem(
                    model=m.get("model"),
                    count=m.get("transactions", 0),
                    total_tokens=tokens,
                    total_cost_unit=cost_u,
                    total_cost_irt=m.get("cost_irt") or 0,
                )
            )

    if isinstance(raw.get("breakdown"), list):
        for b in raw["breakdown"]:
            tokens = b.get("tokens", 0)
            if isinstance(tokens, dict):
                tokens = tokens.get("total", 0)
            summary_items.append(
                SummaryItem(
                    date=b.get("period"),
                    count=b.get("transactions", 0),
                    total_tokens=tokens,
                    total_cost_unit=str(b.get("cost_unit", "0")),
                    total_cost_irt=b.get("cost_irt") or 0,
                )
            )

    raw["summary"] = summary_items
    result = AISummaryResponse.model_validate(raw)
    _set_in_cache(cache_key, result)
    return result


async def get_avalai_transactions(
    settings: Settings,
    *,
    hours_ago: int | None = None,
    start_date: str | None = None,
    end_date: str | None = None,
    page: int = 1,
    page_size: int = 50,
    model: str | None = None,
    status_code: int | None = None,
    force_refresh: bool = False,
) -> AITransactionsResponse:
    params: dict[str, Any] = {
        "page": page,
        "page_size": page_size,
    }
    if start_date and end_date:
        params["start_date"] = start_date
        params["end_date"] = end_date
    elif hours_ago is not None:
        params["hours_ago"] = hours_ago
    else:
        params["hours_ago"] = 24

    if model:
        params["model"] = model
    if status_code is not None:
        params["status_code"] = status_code

    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    cache_key = _cache_key_for(f"avalai:tx:{sorted(params.items())}", key)
    if not force_refresh:
        cached = _get_from_cache(cache_key, TX_CACHE_TTL)
        if cached is not None:
            return cached

    url = f"{settings.avalai_user_base_url.rstrip('/')}/transactions"
    headers = {
        "Authorization": f"Bearer {key}",
        "Content-Type": "application/json",
    }

    async with httpx.AsyncClient(timeout=15.0) as client:
        resp = await client.get(url, headers=headers, params=params)
        if resp.status_code == 401:
            raise RuntimeError("AvalAI API Key is unauthorized or invalid")
        if resp.status_code == 429:
            raise RuntimeError("AvalAI User API rate limit exceeded. Please try again in a few moments.")
        resp.raise_for_status()
        raw = resp.json()

    result = AITransactionsResponse.model_validate(raw)
    _set_in_cache(cache_key, result)
    return result
