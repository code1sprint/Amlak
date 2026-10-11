from __future__ import annotations

from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    openrouter_api_key: str = Field(default="", alias="OPENROUTER_API_KEY")
    openrouter_base_url: str = Field(
        default="https://openrouter.ai/api/v1",
        alias="OPENROUTER_BASE_URL",
    )
    openrouter_site_url: str = Field(
        default="https://amlakepaliz.ir",
        alias="OPENROUTER_SITE_URL",
    )
    openrouter_app_name: str = Field(
        default="amlak-match-ai",
        alias="OPENROUTER_APP_NAME",
    )
    openrouter_model: str = Field(
        default="qwen/qwen3.8-27b:free",
        alias="OPENROUTER_MODEL",
    )
    openrouter_fallback_models: str = Field(
        default="google/gemma-4-31b-it:free,nvidia/nemotron-3-super-120b-a12b:free",
        alias="OPENROUTER_FALLBACK_MODELS",
    )
    openrouter_embed_model: str = Field(
        default="nvidia/nemotron-3-embed-1b:free",
        alias="OPENROUTER_EMBED_MODEL",
    )
    # Staff assistant chat + tools (separate from match/KPI chain).
    openrouter_chat_model: str = Field(
        default="google/gemma-4-31b-it:free",
        alias="OPENROUTER_CHAT_MODEL",
    )
    openrouter_chat_fallback_models: str = Field(
        default="nvidia/nemotron-3-super-120b-a12b:free,google/gemma-4-26b-a4b-it:free",
        alias="OPENROUTER_CHAT_FALLBACK_MODELS",
    )

    ai_host: str = Field(default="0.0.0.0", alias="AI_HOST")
    ai_port: int = Field(default=8090, alias="AI_PORT")
    ai_llm_timeout_sec: float = Field(default=12.0, alias="AI_LLM_TIMEOUT_SEC")
    ai_chat_timeout_sec: float = Field(default=30.0, alias="AI_CHAT_TIMEOUT_SEC")

    def model_chain(self) -> list[str]:
        models = [self.openrouter_model.strip()]
        for part in self.openrouter_fallback_models.split(","):
            m = part.strip()
            if m and m not in models:
                models.append(m)
        return [m for m in models if m]

    def chat_model_chain(self) -> list[str]:
        models = [self.openrouter_chat_model.strip()]
        for part in self.openrouter_chat_fallback_models.split(","):
            m = part.strip()
            if m and m not in models:
                models.append(m)
        return [m for m in models if m]


@lru_cache
def get_settings() -> Settings:
    return Settings()
