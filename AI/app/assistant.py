"""Staff CRM assistant — one OpenRouter turn with optional tools (stateless)."""

from __future__ import annotations

import logging
from typing import Any

import httpx

from app.schemas import (
    AssistantToolCall,
    AssistantTurnRequest,
    AssistantTurnResponse,
    ChatMessage,
)
from app.settings import Settings

log = logging.getLogger("amlak.ai.assistant")

DEFAULT_SYSTEM = """تو دستیار فارسی CRM آژانس املاک برای مشاوران و مدیران هستی.
فقط از نتایج ابزارها (tools) برای پاسخ درباره داده‌های واقعی استفاده کن.
اگر ابزاری نتیجه نداد یا دسترسی نبود، صریح بگو یافت نشد یا دسترسی ندارید — عدد یا رکورد اختراع نکن.
پاسخ کوتاه و کاربردی بده؛ در صورت امکان شناسه یا کد فایل/لید را ذکر کن.
هرگز پیشنهاد تغییر وضعیت معامله، ارسال SMS، یا نوشتن در دیتابیس نده مگر اینکه کاربر فقط راهنمایی بخواهد.
"""


def messages_to_openai(messages: list[ChatMessage]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for m in messages:
        role = (m.role or "").strip()
        if role not in ("system", "user", "assistant", "tool"):
            continue
        item: dict[str, Any] = {"role": role}
        if m.content is not None:
            item["content"] = m.content
        if role == "tool":
            if m.tool_call_id:
                item["tool_call_id"] = m.tool_call_id
            if m.name:
                item["name"] = m.name
        if role == "assistant" and m.tool_calls:
            item["tool_calls"] = normalize_tool_calls_for_openai(m.tool_calls)
            if "content" not in item:
                item["content"] = m.content or ""
        out.append(item)
    return out


def normalize_tool_calls_for_openai(raw: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Accept OpenAI shape or Go StoredToolCall {id,name,arguments}."""
    out: list[dict[str, Any]] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        if isinstance(item.get("function"), dict):
            out.append(item)
            continue
        name = str(item.get("name") or "").strip()
        if not name:
            continue
        out.append(
            {
                "id": str(item.get("id") or ""),
                "type": "function",
                "function": {
                    "name": name,
                    "arguments": str(item.get("arguments") or "{}"),
                },
            }
        )
    return out


def tools_to_openai(tools: list[Any]) -> list[dict[str, Any]]:
    out: list[dict[str, Any]] = []
    for t in tools:
        fn = getattr(t, "function", None) or {}
        name = str(fn.get("name") or "").strip()
        if not name:
            continue
        out.append(
            {
                "type": "function",
                "function": {
                    "name": name,
                    "description": str(fn.get("description") or ""),
                    "parameters": fn.get("parameters") or {"type": "object", "properties": {}},
                },
            }
        )
    return out


def parse_tool_calls(raw: Any) -> list[AssistantToolCall]:
    if not isinstance(raw, list):
        return []
    out: list[AssistantToolCall] = []
    for item in raw:
        if not isinstance(item, dict):
            continue
        fn = item.get("function") or {}
        if not isinstance(fn, dict):
            continue
        name = str(fn.get("name") or "").strip()
        if not name:
            continue
        args = fn.get("arguments")
        if args is None:
            args_s = "{}"
        elif isinstance(args, str):
            args_s = args
        else:
            import json

            args_s = json.dumps(args, ensure_ascii=False)
        out.append(
            AssistantToolCall(
                id=str(item.get("id") or ""),
                name=name,
                arguments=args_s,
            )
        )
    return out


async def assistant_turn(
    settings: Settings,
    req: AssistantTurnRequest,
) -> AssistantTurnResponse:
    key = (settings.openrouter_api_key or "").strip()
    if not key:
        raise RuntimeError("OPENROUTER_API_KEY is not configured")

    system = (req.system or "").strip() or DEFAULT_SYSTEM
    openai_messages = [{"role": "system", "content": system}]
    openai_messages.extend(messages_to_openai(req.messages))
    if len(openai_messages) < 2:
        raise RuntimeError("at least one user/assistant/tool message is required")

    tools = tools_to_openai(req.tools)
    timeout = settings.ai_chat_timeout_sec
    last_err: Exception | None = None

    async with httpx.AsyncClient(timeout=timeout) as client:
        for model in settings.chat_model_chain():
            try:
                payload: dict[str, Any] = {
                    "model": model,
                    "temperature": 0.2,
                    "messages": openai_messages,
                }
                if tools:
                    payload["tools"] = tools
                    payload["tool_choice"] = "auto"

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
                    log.warning("assistant model failed: %s", last_err)
                    continue

                data = resp.json()
                msg = (data.get("choices") or [{}])[0].get("message") or {}
                content = msg.get("content") or ""
                if not isinstance(content, str):
                    content = str(content)
                tool_calls = parse_tool_calls(msg.get("tool_calls"))
                return AssistantTurnResponse(
                    role="assistant",
                    content=content.strip(),
                    toolCalls=tool_calls,
                    model=model,
                    engine="assistant_v1",
                )
            except Exception as exc:  # noqa: BLE001
                last_err = exc
                log.warning("assistant model %s error: %s", model, exc)
                continue

    raise RuntimeError(f"all OpenRouter chat models failed: {last_err}")
