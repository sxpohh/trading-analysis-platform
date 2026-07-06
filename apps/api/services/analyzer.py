"""TradingAgents wrapper — real analysis when configured, mock demo otherwise."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from typing import AsyncIterator

TRADINGAGENTS_AVAILABLE = False
TradingAgentsGraph = None

try:
    from tradingagents.graph.trading_graph import TradingAgentsGraph as _TradingAgentsGraph

    TradingAgentsGraph = _TradingAgentsGraph
    TRADINGAGENTS_AVAILABLE = True
except ImportError:
    pass


@dataclass
class AnalysisJob:
    job_id: str
    ticker: str
    date: str
    status: str = "pending"
    events: list[dict] = field(default_factory=list)
    report: str | None = None


def _has_llm_key() -> bool:
    provider = os.getenv("LLM_PROVIDER", "deepseek").lower()
    key_map = {
        "openai": "OPENAI_API_KEY",
        "deepseek": "DEEPSEEK_API_KEY",
        "anthropic": "ANTHROPIC_API_KEY",
        "qwen": "DASHSCOPE_API_KEY",
        "google": "GOOGLE_API_KEY",
    }
    key_name = key_map.get(provider, "DEEPSEEK_API_KEY")
    return bool(os.getenv(key_name) or os.getenv("OPENAI_API_KEY"))


def _mock_report(ticker: str, date: str) -> str:
    market = "A股" if ticker.endswith((".SS", ".SZ", ".HK")) else "美股"
    return f"""# {ticker} 智能分析报告（演示）

> 分析日期：{date} | 市场：{market} | 模式：Mock Demo（未配置 LLM API Key）

## 摘要

本报告为 **TradingAgents 演示模式** 输出。配置 `DEEPSEEK_API_KEY` 或 `LLM_PROVIDER` 后将启用多智能体真实分析。

## 技术面

- 趋势：震荡偏多
- 关键支撑：待 TradingAgents 接入后自动计算
- 关键阻力：待 TradingAgents 接入后自动计算

## 基本面

- 估值：演示数据
- 行业地位：演示数据

## 情绪面

- 新闻情绪：中性偏积极（演示）
- 社交媒体：数据收集中

## 综合建议

**观望** — 此为 MVP 占位报告，仅供 UI 联调。接入 TradingAgentsGraph 后将由 Bull/Bear/Researcher/Risk Manager 多智能体协作生成正式结论。

---
*Powered by TradingAgents · 自定义 Web 差异化体验*
"""


def _mock_events(ticker: str) -> list[dict]:
    return [
        {"type": "agent_start", "agent": "Market Analyst", "message": f"开始分析 {ticker} 市场数据…"},
        {"type": "agent_thinking", "agent": "Market Analyst", "message": "拉取 OHLCV 与成交量…"},
        {"type": "agent_done", "agent": "Market Analyst", "message": "技术面初筛完成"},
        {"type": "agent_start", "agent": "News Analyst", "message": "检索近期新闻与公告…"},
        {"type": "agent_done", "agent": "News Analyst", "message": "情绪面摘要已生成"},
        {"type": "agent_start", "agent": "Bull Researcher", "message": "构建看涨论据…"},
        {"type": "agent_start", "agent": "Bear Researcher", "message": "构建看跌论据…"},
        {"type": "debate", "agent": "Research Manager", "message": "多空辩论中…"},
        {"type": "agent_done", "agent": "Risk Manager", "message": "风险评估完成"},
        {"type": "complete", "agent": "System", "message": "分析完成，报告已就绪"},
    ]


class AnalyzerService:
    def __init__(self) -> None:
        self._jobs: dict[str, AnalysisJob] = {}

    def create_job(self, job_id: str, ticker: str, date: str) -> AnalysisJob:
        job = AnalysisJob(job_id=job_id, ticker=ticker.upper(), date=date)
        self._jobs[job_id] = job
        return job

    def get_job(self, job_id: str) -> AnalysisJob | None:
        return self._jobs.get(job_id)

    async def run_analysis(self, job: AnalysisJob) -> None:
        job.status = "running"

        if TRADINGAGENTS_AVAILABLE and _has_llm_key() and TradingAgentsGraph is not None:
            try:
                graph = TradingAgentsGraph()
                # TODO: wire TradingAgentsGraph stream callbacks to job.events
                result = graph.propagate(job.ticker, job.date)
                job.report = str(result) if result else _mock_report(job.ticker, job.date)
                job.status = "completed"
                return
            except Exception as exc:
                job.events.append(
                    {"type": "error", "agent": "System", "message": f"TradingAgents 异常，回退演示模式: {exc}"}
                )

        import asyncio

        for event in _mock_events(job.ticker):
            job.events.append(event)
            await asyncio.sleep(0.4)
        job.report = _mock_report(job.ticker, job.date)
        job.status = "completed"

    async def stream_events(self, job_id: str) -> AsyncIterator[dict]:
        job = self._jobs.get(job_id)
        if not job:
            yield {"type": "error", "agent": "System", "message": "任务不存在"}
            return

        sent = 0
        while job.status != "completed" and sent >= len(job.events):
            import asyncio

            await asyncio.sleep(0.3)

        while sent < len(job.events):
            yield job.events[sent]
            sent += 1

        if job.status == "completed" and sent >= len(job.events):
            yield {"type": "complete", "agent": "System", "message": "流式传输结束"}


analyzer_service = AnalyzerService()
