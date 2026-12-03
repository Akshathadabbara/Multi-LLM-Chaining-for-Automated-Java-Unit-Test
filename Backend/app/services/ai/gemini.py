"""
Google Gemini AI Provider implementation.

Uses httpx to call the Gemini generateContent REST API.
API key comes from GEMINI_API_KEY env variable only — never from the frontend.

SECURITY: The API key is NEVER returned in any response.
"""
from __future__ import annotations

import time

import httpx

from app.config import get_settings
from app.services.ai.base import AINotConfiguredError, AIProvider, AIProviderError, AIResponse

settings = get_settings()

_GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta"
_DEPRECATED_MODELS = {
    "gemini-1.5-pro",
    "gemini-1.5-flash",
    "gemini-1.5-flash-8b",
    "gemini-2.0-flash",
    "gemini-2.0-flash-lite",
    "gemini-2.5-flash",
}
_DEFAULT_ACTIVE_GEMINI_MODEL = "gemini-2.5-flash-lite"


class GeminiProvider(AIProvider):
    """Google Gemini AI provider."""

    @property
    def name(self) -> str:
        return "gemini"

    @property
    def is_configured(self) -> bool:
        return settings.gemini_configured

    async def generate(
        self,
        system_prompt: str,
        user_prompt: str,
        model: str | None = None,
        temperature: float = 0.2,
        max_tokens: int = 8192,
    ) -> AIResponse:
        if not self.is_configured:
            raise AINotConfiguredError(
                "Gemini API key is not configured. Set GEMINI_API_KEY in .env",
                provider=self.name,
            )

        effective_model = (model or settings.GEMINI_MODEL or _DEFAULT_ACTIVE_GEMINI_MODEL).strip()
        if effective_model.startswith("models/"):
            effective_model = effective_model[len("models/"):]
        if effective_model in _DEPRECATED_MODELS:
            effective_model = _DEFAULT_ACTIVE_GEMINI_MODEL
        url = f"{_GEMINI_API_BASE}/models/{effective_model}:generateContent"

        payload: dict = {
            "contents": [{"parts": [{"text": user_prompt}], "role": "user"}],
            "generationConfig": {
                "temperature": temperature,
                "maxOutputTokens": min(max_tokens, 8192),
            },
        }
        if system_prompt and system_prompt.strip():
            payload["system_instruction"] = {"parts": [{"text": system_prompt}]}

        api_key = settings.GEMINI_API_KEY.strip().strip('"').strip("'")
        params = {"key": api_key}

        start = time.monotonic()
        async with httpx.AsyncClient(timeout=settings.AI_TIMEOUT_SECONDS) as client:
            for attempt in range(max(4, settings.AI_MAX_RETRIES + 2)):
                try:
                    resp = await client.post(url, json=payload, params=params)
                    resp.raise_for_status()
                    data = resp.json()
                    latency_ms = int((time.monotonic() - start) * 1000)

                    candidates = data.get("candidates", [])
                    if not candidates:
                        raise AIProviderError("Gemini returned no candidates", provider=self.name)

                    candidate = candidates[0]

                    # Check finish reason for blocked / safety-filtered responses
                    finish_reason = candidate.get("finishReason", "")
                    if finish_reason in ("SAFETY", "RECITATION", "PROHIBITED_CONTENT"):
                        raise AIProviderError(
                            f"Gemini response blocked by safety filter (finishReason={finish_reason}). "
                            "Try rephrasing your prompt.",
                            provider=self.name,
                        )

                    # Defensive extraction — parts may be empty or text key may be missing
                    parts = candidate.get("content", {}).get("parts", [])
                    if not parts:
                        raise AIProviderError(
                            "Gemini returned an empty response (no parts). "
                            f"finishReason={finish_reason!r}. "
                            "The model may have produced no output — try again or reduce prompt size.",
                            provider=self.name,
                        )

                    text_parts = [p.get("text", "") for p in parts if "text" in p]
                    if not text_parts:
                        raise AIProviderError(
                            "Gemini response contained no text output. "
                            f"finishReason={finish_reason!r}.",
                            provider=self.name,
                        )

                    content = "".join(text_parts)
                    usage_meta = data.get("usageMetadata", {})

                    return AIResponse(
                        provider=self.name,
                        model=effective_model,
                        content=content,
                        prompt_tokens=usage_meta.get("promptTokenCount", 0),
                        completion_tokens=usage_meta.get("candidatesTokenCount", 0),
                        total_tokens=usage_meta.get("totalTokenCount", 0),
                        latency_ms=latency_ms,
                    )
                except httpx.HTTPStatusError as e:
                    if attempt < settings.AI_MAX_RETRIES and e.response.status_code in (429, 500, 502, 503, 504):
                        import asyncio
                        await asyncio.sleep(2.0 * (attempt + 1))
                        continue
                    err_detail = ""
                    try:
                        err_json = e.response.json()
                        err_detail = err_json.get("error", {}).get("message", "")
                    except Exception:
                        err_detail = (e.response.text or "")[:240]
                    msg = f"Gemini request failed: HTTP {e.response.status_code}"
                    if err_detail:
                        msg = f"{msg} — {err_detail}"
                    raise AIProviderError(
                        msg,
                        provider=self.name,
                        status_code=e.response.status_code,
                    ) from e
                except httpx.TimeoutException as e:
                    if attempt < settings.AI_MAX_RETRIES:
                        continue
                    raise AIProviderError(
                        "Gemini request timed out",
                        provider=self.name,
                    ) from e

        raise AIProviderError("Gemini request failed after all retries", provider=self.name)
