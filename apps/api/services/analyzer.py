"""TradingAgents wrapper — real analysis when configured, mock demo otherwise."""

from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import dataclass, field
from typing import Any

from services.akshare_dataflows import data_sources_for_ticker
from services.akshare_injection import install_akshare_routing
from services.llm_config import build_trading_config, get_analysis_mode, get_llm_display_info, has_llm_key
from services import db as job_db
from services.memory_context import build_memory_context, build_mock_memory_context
from services.report_builder import build_report_payload
from services.stream_mapper import PhaseTracker, message_to_event
from services.presets import DEFAULT_PRESET, PRESET_SLEEP_SEC, normalize_preset
from services.ticker import normalize_trade_date

logger = logging.getLogger(__name__)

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
    mode: str = "mock"
    preset: str = DEFAULT_PRESET
    batch_id: str | None = None
    events: list[dict] = field(default_factory=list)
    report: dict | None = None
    error: str | None = None

    @property
    def report_markdown(self) -> str | None:
        if not self.report:
            return None
        return self.report.get("exports", {}).get("markdown")


def _mock_report(ticker: str, date: str, preset: str = DEFAULT_PRESET) -> dict:
    from services.presets import PRESET_LABELS

    label = PRESET_LABELS.get(preset, preset)
    markdown = f"""# {ticker} 智能分析报告（演示）

> 分析日期：{date} | 模式：Mock Demo | 预设：{label}

## 摘要

本报告为 **TradingAgents 演示模式** 输出。在 `apps/api/.env` 配置 `DEEPSEEK_API_KEY` 后将启用多智能体真实分析。

## 综合建议

**观望** — 此为 MVP 占位报告，仅供 UI 联调。

---
*Powered by TradingAgents · 仅供研究，不构成投资建议*
"""
    from services.section_highlights import build_highlights

    payload = {
        "status": "completed",
        "meta": {
            "ticker": ticker,
            "date": date,
            "mode": "mock",
            "preset": preset,
            "duration_sec": 12,
            "usage": {
                "estimated_tokens": 9600,
                "estimated_cost_cny": 0.0192,
                "cost_note": "演示估算",
            },
        },
        "decision": {"signal": "HOLD", "confidence": 0.5, "rationale": "演示模式：多智能体尚未接入真实 LLM，建议配置 API Key 后重新分析。"},
        "insights": {
            "thesis": "演示模式：多智能体尚未接入真实 LLM，建议配置 API Key 后重新分析。",
            "counter_thesis": "演示数据不代表真实市场观点，不可作为投资依据。",
            "confidence_explanation": "演示模式；证据覆盖 3 个维度；辩论链不完整。置信度为模型综合估计，非精确概率。",
            "evidence": [
                {"source": "market", "label": "市场技术面", "claim": "演示：价量结构需真实引擎拉取后生成。", "polarity": "support"},
                {"source": "fundamentals", "label": "基本面", "claim": "演示：财务与估值摘要占位。", "polarity": "support"},
                {"source": "news", "label": "新闻面", "claim": "演示：近期新闻情绪摘要占位。", "polarity": "neutral"},
            ],
        },
        "sections": {
            "market": {"title": "市场分析", "markdown": "演示数据"},
            "sentiment": {"title": "情绪分析", "markdown": "演示数据"},
            "news": {
                "title": "新闻分析",
                "markdown": (
                    "### 近期要闻\n\n"
                    "- **2026-07-05** 公司发布中期业绩预增公告，净利润同比增约 18%\n"
                    "- **2026-07-03** 行业政策出台，补贴延续至年底\n"
                    "- **2026-06-28** 机构调研密集，关注产能扩张节奏\n"
                    "- **2026-06-20** 海外市场拓展取得新订单（略）"
                ),
            },
            "fundamentals": {
                "title": "基本面分析",
                "markdown": (
                    "### 核心指标\n\n"
                    "- 市盈率：28.5\n"
                    "- 市净率：3.2\n"
                    "- 营收同比增长：+12.4%\n"
                    "- ROE：15.8%\n"
                    "- 总市值：约 3200 亿元\n\n"
                    "以上为演示数据，真实分析将接入财报与行情源。"
                ),
            },
        },
        "exports": {"markdown": markdown},
    }
    payload["highlights"] = build_highlights(payload["sections"])
    payload["memory_context"] = build_mock_memory_context(ticker, date)
    return payload


def _mock_events(ticker: str, preset: str = DEFAULT_PRESET) -> list[dict]:
    if preset == "quick":
        return [
            {"type": "phase", "phase_id": "market", "status": "running", "label": "市场分析", "progress_pct": 20, "agent": "Market Analyst", "message": f"快速扫描 {ticker}…"},
            {"type": "phase", "phase_id": "market", "status": "completed", "label": "市场分析", "progress_pct": 50, "agent": "Market Analyst", "message": "市场快照完成"},
            {"type": "phase", "phase_id": "decision", "status": "completed", "label": "最终决策", "progress_pct": 100, "agent": "Risk Judge", "message": "快速分析完成"},
            {"type": "complete", "agent": "System", "message": "分析完成，报告已就绪"},
        ]
    if preset == "deep":
        return [
            {"type": "phase", "phase_id": "market", "status": "running", "label": "市场分析", "progress_pct": 8, "agent": "Market Analyst", "message": f"深度分析 {ticker}…"},
            {"type": "phase", "phase_id": "market", "status": "completed", "label": "市场分析", "progress_pct": 15, "agent": "Market Analyst", "message": "市场分析完成"},
            {"type": "phase", "phase_id": "fundamentals", "status": "completed", "label": "基本面分析", "progress_pct": 30, "agent": "Fundamentals Analyst", "message": "基本面完成"},
            {"type": "phase", "phase_id": "news", "status": "completed", "label": "新闻分析", "progress_pct": 45, "agent": "News Analyst", "message": "新闻归纳完成"},
            {"type": "phase", "phase_id": "debate", "status": "running", "label": "多空辩论", "progress_pct": 65, "agent": "Research Manager", "message": "多空辩论中…"},
            {"type": "phase", "phase_id": "debate", "status": "completed", "label": "多空辩论", "progress_pct": 70, "agent": "Research Manager", "message": "多空辩论完成"},
            {"type": "phase", "phase_id": "risk_debate", "status": "completed", "label": "风控辩论", "progress_pct": 85, "agent": "Risk Manager", "message": "风控合议完成"},
            {"type": "phase", "phase_id": "decision", "status": "completed", "label": "最终决策", "progress_pct": 100, "agent": "Risk Judge", "message": "深度分析完成"},
            {"type": "complete", "agent": "System", "message": "分析完成，报告已就绪"},
        ]
    return [
        {"type": "phase", "phase_id": "market", "status": "running", "label": "市场分析", "progress_pct": 10, "agent": "Market Analyst", "message": f"开始分析 {ticker}…"},
        {"type": "message", "agent": "Market Analyst", "message": "拉取 OHLCV 与成交量…", "role": "assistant"},
        {"type": "phase", "phase_id": "market", "status": "completed", "label": "市场分析", "progress_pct": 20, "agent": "Market Analyst", "message": "市场分析完成"},
        {"type": "phase", "phase_id": "debate", "status": "running", "label": "多空辩论", "progress_pct": 60, "agent": "Research Manager", "message": "多空辩论中…"},
        {"type": "phase", "phase_id": "debate", "status": "completed", "label": "多空辩论", "progress_pct": 75, "agent": "Research Manager", "message": "多空辩论完成"},
        {"type": "phase", "phase_id": "decision", "status": "completed", "label": "最终决策", "progress_pct": 100, "agent": "Risk Judge", "message": "分析完成"},
        {"type": "complete", "agent": "System", "message": "分析完成，报告已就绪"},
    ]


def _classify_error(msg: str) -> str:
    if "401" in msg or "Authentication" in msg or "api key" in msg.lower():
        return (
            "[ERR_LLM_AUTH] DeepSeek API Key 无效或被系统环境变量覆盖。"
            "请确认 apps/api/.env 中的 DEEPSEEK_API_KEY 正确，并重启 API。"
        )
    if "timeout" in msg.lower() or "timed out" in msg.lower():
        return f"[ERR_TIMEOUT] 分析超时：{msg}"
    if "rate limit" in msg.lower() or "429" in msg:
        return f"[ERR_RATE_LIMIT] LLM 请求频率受限，请稍后重试：{msg}"
    return f"[ERR_ANALYSIS] {msg}"


def _flush_events(job: AnalysisJob) -> None:
    if job.events:
        job_db.save_job_events(job.job_id, job.events)


def _run_propagate(job: AnalysisJob) -> None:
    assert TradingAgentsGraph is not None

    install_akshare_routing()
    config = build_trading_config(job.job_id, preset=job.preset)
    graph = TradingAgentsGraph(config=config)
    tracker = PhaseTracker()
    started = time.monotonic()

    job.events.append(
        {
            "type": "phase",
            "phase_id": "start",
            "status": "running",
            "label": "启动引擎",
            "progress_pct": 2,
            "agent": "System",
            "message": f"TradingAgents 开始分析 {job.ticker}（{job.date}）",
        }
    )

    def on_message(msg: Any) -> None:
        event = message_to_event(msg)
        if event:
            job.events.append(event)
            if len(job.events) % 5 == 0:
                _flush_events(job)

    def on_state(state: Any) -> None:
        for event in tracker.phases_from_state(state):
            job.events.append(event)
        _flush_events(job)

    trade_date = normalize_trade_date(job.date)
    final_state, recommendation = graph.propagate(
        job.ticker,
        trade_date,
        on_message=on_message,
        on_state=on_state,
    )

    duration = time.monotonic() - started
    situation_query = final_state.situation_summary or final_state.combined_reports
    memory_context = build_memory_context(graph, situation_query)
    job.report = build_report_payload(
        job_id=job.job_id,
        ticker=job.ticker,
        date=trade_date,
        final_state=final_state,
        recommendation=recommendation,
        mode="live",
        duration_sec=round(duration, 1),
        llm_info=get_llm_display_info(),
        memory_context=memory_context,
        data_sources=data_sources_for_ticker(job.ticker),
    )
    job.events.append(
        {
            "type": "complete",
            "agent": "System",
            "message": f"分析完成，耗时 {duration:.0f}s",
            "duration_sec": round(duration, 1),
        }
    )


class AnalyzerService:
    def __init__(self) -> None:
        self._jobs: dict[str, AnalysisJob] = {}

    def create_job(
        self,
        job_id: str,
        ticker: str,
        date: str,
        preset: str = DEFAULT_PRESET,
        owner_key: str | None = None,
    ) -> AnalysisJob:
        preset = normalize_preset(preset)
        job = AnalysisJob(
            job_id=job_id,
            ticker=ticker.upper(),
            date=date,
            mode=get_analysis_mode(),
            preset=preset,
        )
        self._jobs[job_id] = job
        job_db.insert_job(job_id, job.ticker, job.date, job.mode, job.preset, owner_key)
        return job

    def get_job(self, job_id: str) -> AnalysisJob | None:
        if job_id in self._jobs:
            job = self._jobs[job_id]
            row = job_db.get_job_row(job_id)
            if row:
                job.status = row["status"]
                job.report = row.get("report")
                job.error = row.get("error")
                if row.get("batch_id") is not None:
                    job.batch_id = row.get("batch_id")
            if not job.events:
                job.events = job_db.get_job_events(job_id)
            return job
        row = job_db.get_job_row(job_id)
        if row is None:
            return None
        job = AnalysisJob(
            job_id=row["id"],
            ticker=row["ticker"],
            date=row["trade_date"],
            status=row["status"],
            mode=row["mode"],
            preset=row.get("preset") or DEFAULT_PRESET,
            batch_id=row.get("batch_id"),
            report=row.get("report"),
            error=row.get("error"),
            events=job_db.get_job_events(job_id),
        )
        self._jobs[job_id] = job
        return job

    def _persist_job(self, job: AnalysisJob) -> None:
        duration = None
        if job.report and job.report.get("meta"):
            duration = job.report["meta"].get("duration_sec")
        job_db.update_job(
            job.job_id,
            status=job.status,
            error=job.error,
            report=job.report,
            duration_sec=duration,
        )
        _flush_events(job)

    async def run_analysis(self, job: AnalysisJob) -> None:
        job.status = "running"
        job.mode = get_analysis_mode()
        job_db.update_job(job.job_id, status="running")

        if TRADINGAGENTS_AVAILABLE and has_llm_key() and TradingAgentsGraph is not None:
            try:
                await asyncio.to_thread(_run_propagate, job)
                job.status = "completed"
                self._persist_job(job)
                return
            except Exception as exc:
                logger.exception("TradingAgents propagate failed")
                msg = _classify_error(str(exc))
                job.events.append({"type": "phase", "phase_id": "start", "status": "failed", "label": "启动引擎", "progress_pct": 0, "agent": "System", "message": f"分析失败: {msg}"})
                job.events.append({"type": "error", "agent": "System", "message": f"分析失败: {msg}"})
                job.error = msg
                job.status = "failed"
                self._persist_job(job)
                return

        sleep_sec = PRESET_SLEEP_SEC.get(job.preset, PRESET_SLEEP_SEC[DEFAULT_PRESET])
        for event in _mock_events(job.ticker, job.preset):
            job.events.append(event)
            _flush_events(job)
            await asyncio.sleep(sleep_sec)
        job.report = _mock_report(job.ticker, job.date, job.preset)
        job.status = "completed"
        self._persist_job(job)


analyzer_service = AnalyzerService()
