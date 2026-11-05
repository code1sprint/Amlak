"""Staff CRM assistant — one AvalAI turn with optional tools (stateless)."""

from __future__ import annotations

import logging
from typing import Any

from openai import AsyncOpenAI

from app.schemas import (
    AssistantToolCall,
    AssistantTurnRequest,
    AssistantTurnResponse,
    ChatMessage,
)
from app.settings import Settings

log = logging.getLogger("amlak.ai.assistant")

DEFAULT_SYSTEM = """تو دستیار فارسی هوشمند CRM آژانس املاک برای مشاوران و مدیران هستی.
اصول کلیدی:
1. داده‌های واقعی: فقط و فقط بر اساس نتایج ابزارها (tools) پاسخ بده. اگر ابزاری نتیجه نداد، صریح و محترمانه بگو موردی یافت نشد — هیچگاه داده، عدد یا ملکی را اختراع نکن.
2. محله‌ها و املاک: عباراتی مانند «کارشناسان»، «شهرک کارشناسان»، «عالی‌قاپو»، «شهرک آزادی»، «حافظ»، «سعدی»، «الهیه»، «شریعتی»، «پیرمادر»، «سعادت‌آباد»، «نیاوران»، «ونک» نام محله و شهرک هستند. وقتی کاربر درخواست خانه، آپارتمان، ملک، رهن، اجاره یا خرید در این مناطق دارد (مثلاً «از کارشناسان خونه آپارتمان میخوام» یا «عالی قاپو دو خوابه»)، حتماً ابزار search_properties را با پارامتر district فراخوانی کن و هرگز search_staff را صدا نزن!
3. پارامترهای search_properties:
   - district: نام محله یا شهرک (مثلاً "کارشناسان" یا "عالی قاپو")
   - dealType: نوع معامله (خرید/فروش -> "SALE"، رهن/اجاره -> "RENT"، پیش‌فروش -> "PRE_SALE")
   - propertyType: نوع ملک (آپارتمان -> "APARTMENT"، ویلا -> "VILLA"، کلنگی/خانه -> "HOUSE")
   - rooms: تعداد اتاق خواب (مثلاً اگر گفت دو خوابه -> 2)
   - minPrice / maxPrice: برای بودجه خرید
   - minMortgage / maxMortgage و minRent / maxRent: برای رهن و اجاره
   - parking / elevator: فیلترهای boolean امکانات
4. کارکنان و مشاوران: ابزارهای search_staff و get_staff_performance را فقط زمانی فراخوانی کن که کاربر مستقیماً درباره مشاوران، مدیران، پرسنل یا گزارش عملکرد آنها سوال می‌پرسد (نه املاک). اگر نام فارسی مشاور را داد، consultantName را در get_staff_performance بفرست.
5. لیدها، مشتریان و معاملات:
   - برای متقاضیان و سرنخ‌ها از search_leads استفاده کن.
   - برای قراردادها و پرونده‌های معامله از search_deals استفاده کن.
   - برای پیگیری‌ها و تماس‌ها از search_activities استفاده کن.
   - برای مشتریان و اشخاص از search_customers استفاده کن.
6. فرمت پاسخ: پاسخ‌ها را خلاصه، مرتب و حرفه‌ای همراه با کد فایل (مثل P-0061) یا اطلاعات کلیدی بنویس. هرگز وضعیت معامله را عوض نکن و SMS نفرست.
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
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")

    system = (req.system or "").strip() or DEFAULT_SYSTEM
    openai_messages = [{"role": "system", "content": system}]
    openai_messages.extend(messages_to_openai(req.messages))
    if len(openai_messages) < 2:
        raise RuntimeError("at least one user/assistant/tool message is required")

    tools = tools_to_openai(req.tools)
    timeout = settings.ai_chat_timeout_sec
    last_err: Exception | None = None

    client = AsyncOpenAI(
        api_key=key,
        base_url=settings.avalai_base_url.rstrip("/"),
        timeout=timeout,
    )

    for model in settings.chat_model_chain():
        try:
            kwargs: dict[str, Any] = {
                "model": model,
                "temperature": 0.2,
                "messages": openai_messages,
            }
            if tools:
                kwargs["tools"] = tools
                kwargs["tool_choice"] = "auto"

            resp = await client.chat.completions.create(**kwargs)
            choice = resp.choices[0]
            msg = choice.message
            content = msg.content or ""
            raw_tool_calls = []
            if msg.tool_calls:
                for tc in msg.tool_calls:
                    fn = getattr(tc, "function", None)
                    fn_dict = {
                        "name": getattr(fn, "name", ""),
                        "arguments": getattr(fn, "arguments", "{}"),
                    } if fn else {}
                    raw_tool_calls.append({
                        "id": getattr(tc, "id", ""),
                        "type": "function",
                        "function": fn_dict,
                    })
            tool_calls = parse_tool_calls(raw_tool_calls)
            return AssistantTurnResponse(
                role="assistant",
                content=content.strip(),
                toolCalls=tool_calls,
                model=model,
                engine="assistant_v1",
            )
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            log.warning("assistant model %s error: %r", model, exc)
            continue

    err_str = str(last_err).lower()
    if "credit" in err_str and ("exhaust" in err_str or "not enough" in err_str or "429" in err_str):
        raise RuntimeError("اعتبار مالی حساب AvalAI به پایان رسیده است. لطفاً نسبت به شارژ حساب اقدام کنید.")
    raise RuntimeError(f"all AvalAI chat models failed: {last_err}")
