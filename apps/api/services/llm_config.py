"""Build TradingAgentsConfig from environment variables."""

from __future__ import annotations

import os
from pathlib import Path

from tradingagents.config import TradingAgentsConfig, ResponseLanguage
from tradingagents.llm import LLMProvider

_API_ROOT = Path(__file__).resolve().parents[1]
_DATA_ROOT = _API_ROOT / "data" / "jobs"


def _env_int(name: str, default: int) -> int:
    raw = os.getenv(name)
    return int(raw) if raw else default


def has_llm_key() -> bool:
    return bool(
        os.getenv("DEEPSEEK_API_KEY")
        or os.getenv("OPENAI_API_KEY")
        or os.getenv("ANTHROPIC_API_KEY")
        or os.getenv("DASHSCOPE_API_KEY")
    )


def get_analysis_mode() -> str:
    return "live" if has_llm_key() else "mock"


def setup_llm_env() -> None:
    """Map DEEPSEEK_API_KEY to OpenAI-compatible env for LangChain openai provider."""
    deepseek_key = os.getenv("DEEPSEEK_API_KEY")
    if not deepseek_key:
        return
    # DeepSeek 官方 OpenAI 兼容接口
    os.environ["OPENAI_API_KEY"] = deepseek_key
    os.environ.setdefault("OPENAI_API_BASE", "https://api.deepseek.com")


def _strip_model_prefix(model: str) -> str:
    if model.startswith("deepseek/"):
        return model.split("/", 1)[1]
    return model


def get_llm_display_info() -> dict[str, str]:
    """Return human-readable LLM info for report metadata."""
    provider = os.getenv("LLM_PROVIDER", "openai").lower()
    deep_model = _strip_model_prefix(os.getenv("DEEP_THINK_MODEL", "deepseek-reasoner"))
    quick_model = _strip_model_prefix(os.getenv("QUICK_THINK_MODEL", "deepseek-chat"))
    if os.getenv("DEEPSEEK_API_KEY"):
        provider_label = "DeepSeek（OpenAI 兼容 API）"
    else:
        provider_label = provider
    return {
        "provider": provider_label,
        "deep_think_llm": deep_model,
        "quick_think_llm": quick_model,
        "response_language": os.getenv("RESPONSE_LANGUAGE", "zh-CN"),
    }


def build_trading_config(job_id: str, preset: str = "standard") -> TradingAgentsConfig:
    setup_llm_env()

    # openai provider + DeepSeek base URL 比 litellm 路由更稳定
    provider = os.getenv("LLM_PROVIDER", "openai").lower()
    if provider in ("deepseek", "litellm"):
        provider = "openai"

    deep_model = _strip_model_prefix(os.getenv("DEEP_THINK_MODEL", "deepseek-reasoner"))
    quick_model = _strip_model_prefix(os.getenv("QUICK_THINK_MODEL", "deepseek-chat"))

    normalized = preset.strip().lower() if preset else "standard"
    if normalized == "quick":
        deep_model = quick_model
        debate_rounds = 1
        risk_rounds = 0
        reasoning = "low"
    elif normalized == "deep":
        debate_rounds = max(2, _env_int("MAX_DEBATE_ROUNDS", 2))
        risk_rounds = max(2, _env_int("MAX_RISK_DISCUSS_ROUNDS", 2))
        reasoning = "high"
    else:
        debate_rounds = _env_int("MAX_DEBATE_ROUNDS", 1)
        risk_rounds = _env_int("MAX_RISK_DISCUSS_ROUNDS", 1)
        reasoning = "medium"

    language = os.getenv("RESPONSE_LANGUAGE", "zh-CN")
    if language not in ("zh-CN", "zh-TW", "en-US", "ja-JP", "ko-KR", "de-DE"):
        language = "zh-CN"

    results_dir = _DATA_ROOT / job_id / "results"
    results_dir.mkdir(parents=True, exist_ok=True)

    return TradingAgentsConfig(
        results_dir=results_dir,
        llm_provider=provider,  # type: ignore[arg-type]
        deep_think_llm=deep_model,
        quick_think_llm=quick_model,
        response_language=language,  # type: ignore[arg-type]
        max_debate_rounds=debate_rounds,
        max_risk_discuss_rounds=risk_rounds,
        max_recur_limit=_env_int("MAX_RECUR_LIMIT", 50),
        reasoning_effort=reasoning,  # type: ignore[arg-type]
    )
