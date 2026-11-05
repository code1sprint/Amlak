from __future__ import annotations

import json
import logging
import re
from typing import Any

from openai import APIConnectionError, AsyncOpenAI, BadRequestError

from app.settings import Settings

log = logging.getLogger("amlak.ai.client")

JSON_FENCE_RE = re.compile(r"```(?:json)?\s*([\s\S]*?)```", re.IGNORECASE)


async def chat_json(
    settings: Settings,
    *,
    system: str,
    user: str,
    timeout_sec: float | None = None,
) -> tuple[dict[str, Any], str]:
    """Call AvalAI chat completions; try primary then fallback models.

    Returns (parsed_json, model_used).
    """
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    timeout = timeout_sec if timeout_sec is not None else settings.ai_llm_timeout_sec
    last_err: Exception | None = None

    client = AsyncOpenAI(
        api_key=key,
        base_url=settings.avalai_base_url.rstrip("/"),
        timeout=timeout,
        max_retries=0,
    )

    for model in settings.model_chain():
        try:
            kwargs = {
                "model": model,
                "temperature": 0.2,
                "messages": [
                    {"role": "system", "content": system},
                    {"role": "user", "content": user},
                ],
                "response_format": {"type": "json_object"},
            }
            try:
                resp = await client.chat.completions.create(**kwargs)
            except BadRequestError as e:
                # If json_object mode is not supported by this provider, retry without response_format
                log.warning("model %s does not support json_object mode (%r), retrying standard mode", model, e)
                kwargs.pop("response_format", None)
                resp = await client.chat.completions.create(**kwargs)

            content = resp.choices[0].message.content or ""
            parsed = extract_json_object(content)
            if not isinstance(parsed, dict):
                raise RuntimeError("LLM response is not a JSON object")
            return parsed, model
        except Exception as exc:  # noqa: BLE001 — try next model
            last_err = exc
            log.warning("model %s error: %r", model, exc)
            if isinstance(exc, APIConnectionError):
                log.info("APIConnectionError: host unreachable, skipping remaining model fallbacks")
                break
            continue

    err_str = str(last_err).lower()
    if "credit" in err_str and ("exhaust" in err_str or "not enough" in err_str or "429" in err_str):
        raise RuntimeError("اعتبار مالی حساب AvalAI به پایان رسیده است. لطفاً نسبت به شارژ حساب اقدام کنید.")
    raise RuntimeError(f"all AvalAI models failed: {last_err}")


def extract_json_object(text: str) -> Any:
    raw = (text or "").strip()
    if not raw:
        raise RuntimeError("empty LLM content")
    fence = JSON_FENCE_RE.search(raw)
    if fence:
        raw = fence.group(1).strip()
    try:
        return json.loads(raw)
    except json.JSONDecodeError as exc:
        raise RuntimeError(f"invalid JSON from LLM: {exc}: {raw[:200]}") from exc
