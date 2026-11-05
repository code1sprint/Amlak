from __future__ import annotations

import logging
from openai import AsyncOpenAI

from app.settings import Settings

log = logging.getLogger("amlak.ai.embed")

DEFAULT_EMBED_MODEL = "text-embedding-3-small"


async def embed_texts(settings: Settings, texts: list[str]) -> tuple[list[list[float]], str]:
    key = (settings.avalai_api_key or "").strip()
    if not key:
        raise RuntimeError("AVALAI_API_KEY is not configured")
    if not texts:
        return [], settings.avalai_embed_model

    model = (settings.avalai_embed_model or DEFAULT_EMBED_MODEL).strip()
    timeout = 3.0

    client = AsyncOpenAI(
        api_key=key,
        base_url=settings.avalai_base_url.rstrip("/"),
        timeout=timeout,
        max_retries=0,
    )

    try:
        resp = await client.embeddings.create(
            model=model,
            input=texts,
        )
    except Exception as exc:
        log.exception("AvalAI embeddings failed: %s", exc)
        err_str = str(exc).lower()
        if "credit" in err_str and ("exhaust" in err_str or "not enough" in err_str or "429" in err_str):
            raise RuntimeError("اعتبار مالی حساب AvalAI به پایان رسیده است. لطفاً نسبت به شارژ حساب اقدام کنید.") from exc
        raise RuntimeError(f"AvalAI embeddings error: {exc}") from exc

    by_index: dict[int, list[float]] = {}
    for item in resp.data:
        by_index[item.index] = [float(x) for x in item.embedding]

    vectors: list[list[float]] = []
    for i in range(len(texts)):
        if i not in by_index:
            raise RuntimeError(f"missing embedding for index {i}")
        vectors.append(by_index[i])

    used_model = str(getattr(resp, "model", None) or model)
    return vectors, used_model
