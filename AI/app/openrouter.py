from __future__ import annotations

import json
import logging
import re
from typing import Any

import httpx

from app.settings import Settings

log = logging.getLogger("amlak.ai.openrouter")

JSON_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)```", re.IGNORECASE)


async def chat_json(
    settings: Settings,
    *,
    system: str,
    user: str,
    timeout_sec: float | None = None,
) -> tuple[dict[str, Any], str]:
    """Call OpenRouter chat completions; try primary then fallback models.

    Returns (parsed_json, model_used).
    """
    key = (settings.openrouter_api_key or "").strip()
    if not key:
        raise RuntimeError("OPENROUTER_API_KEY is not configured")

    timeout = timeout_sec if timeout_sec is not None else settings.ai_llm_timeout_sec
    last_err: Exception | None = None
    async with httpx.AsyncClient(timeout=timeout) as client:
        for model in settings.model_chain():
            try:
                payload = {
                    "model": model,
                    "temperature": 0.2,
                    "messages": [
                        {"role": "system", "content": system},
                        {"role": "user", "content": user},
                    ],
                }
                # Prefer JSON mode when the provider supports it.
                payload["response_format"] = {"type": "json_object"}
                resp = await client.post(
                    f"{settings.openrouter_base_url.rstrip('/')}/chat/completions",
                    headers={
                        "Authorization": f"Bearer {key}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": settings.openrouter_site_url,
                        "X-Title": settings.openrouter_app_name,
                    },
                    json=payload,
                )
                if resp.status_code >= 400:
                    # Retry without response_format for picky free models.
                    payload.pop("response_format", None)
                    resp = await client.post(
                        f"{settings.openrouter_base_url.rstrip('/')}/chat/completions",
                        headers={
                            "Authorization": f"Bearer {key}",
                            "Content-Type": "application/json",
                            "HTTP-Referer": settings.openrouter_site_url,
                            "X-Title": settings.openrouter_app_name,
                        },
                        json=payload,
                    )
                if resp.status_code >= 400:
                    last_err = RuntimeError(
                        f"OpenRouter {model} HTTP {resp.status_code}: {resp.text[:300]}"
                    )
                    log.warning("model failed: %s", last_err)
                    continue
                data = resp.json()
                content = (
                    data.get("choices", [{}])[0]
                    .get("message", {})
                    .get("content", "")
                )
                parsed = extract_json_object(content)
                if not isinstance(parsed, dict):
                    raise RuntimeError("LLM response is not a JSON object")
                return parsed, model
            except Exception as exc:  # noqa: BLE001 — try next model
                last_err = exc
                log.warning("model %s error: %s", model, exc)
                continue
    raise RuntimeError(f"all OpenRouter models failed: {last_err}")


def extract_json_object(text: str) -> Any:
    raw = (text or "").strip()
    if not raw:
        raise RuntimeError("empty LLM content")
    fence = JSON_FENCE_RE.search(raw)
    if fence:
        raw = fence.group(1).strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        start = raw.find("{")
        end = raw.rfind("}")
        if start >= 0 and end > start:
            return json.loads(raw[start : end + 1])
        raise
