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
    """Ensure LiteLLM can reach DeepSeek when DEEPSEEK_API_KEY is set."""
    deepseek_key = os.getenv("DEEPSEEK_API_KEY")
    if deepseek_key and not os.getenv("OPENAI_API_KEY"):
        # LiteLLM deepseek routes accept DEEPSEEK_API_KEY natively.
        pass


def build_trading_config(job_id: str) -> TradingAgentsConfig:
    setup_llm_env()
    provider = os.getenv("LLM_PROVIDER", "litellm").lower()
    if provider == "deepseek":
        provider = "litellm"

    deep_model = os.getenv("DEEP_THINK_MODEL", "deepseek/deepseek-reasoner")
    quick_model = os.getenv("QUICK_THINK_MODEL", "deepseek/deepseek-chat")

    if provider == "litellm" and not deep_model.startswith("deepseek/"):
        deep_model = f"deepseek/{deep_model}"
    if provider == "litellm" and not quick_model.startswith("deepseek/"):
        quick_model = f"deepseek/{quick_model}"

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
        max_debate_rounds=_env_int("MAX_DEBATE_ROUNDS", 1),
        max_risk_discuss_rounds=_env_int("MAX_RISK_DISCUSS_ROUNDS", 1),
        max_recur_limit=_env_int("MAX_RECUR_LIMIT", 50),
        reasoning_effort=os.getenv("REASONING_EFFORT", "medium"),  # type: ignore[arg-type]
    )
