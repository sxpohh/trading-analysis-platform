"""Trading Analysis API — FastAPI backend."""

from __future__ import annotations

import asyncio
import json
import uuid
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

from services.analyzer import analyzer_service
from services.api_security import (
    SecurityMiddleware,
    check_resource_access,
    creation_owner_key,
    owner_key_from_request,
)
from services.llm_config import get_analysis_mode, has_llm_key
from services.market import fetch_market
from services.presets import DEFAULT_PRESET, normalize_preset
from services.queue import job_queue, new_batch_id
from services.ticker import DEFAULT_TICKER, normalize_ticker, normalize_trade_date

_API_DIR = Path(__file__).resolve().parent
# override=True: 本地 apps/api/.env 优先于系统环境里可能存在的旧 Key
load_dotenv(_API_DIR / ".env", override=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    from services import db as job_db

    job_db.init_db()
    yield


app = FastAPI(
    title="Trading Analysis API",
    description="Multi-agent stock analysis powered by TradingAgents",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(SecurityMiddleware)


class AnalyzeRequest(BaseModel):
    ticker: str = Field(default=DEFAULT_TICKER, examples=["000021.SZ", "AAPL", "0700.HK"])
    date: str = Field(..., examples=["2026-07-06"])
    preset: str = Field(default=DEFAULT_PRESET, examples=["quick", "standard", "deep"])


class AnalyzeResponse(BaseModel):
    job_id: str
    ticker: str
    date: str
    mode: str
    preset: str


class WatchlistRequest(BaseModel):
    ticker: str
    note: str = ""


class BatchAnalyzeRequest(BaseModel):
    tickers: list[str] = Field(..., min_length=1, max_length=20)
    date: str = Field(..., examples=["2026-07-07"])


class BacktestRequest(BaseModel):
    tickers: list[str] = Field(..., min_length=1, max_length=5, examples=[["AAPL"]])
    start_date: str = Field(..., examples=["2026-06-01"])
    end_date: str = Field(..., examples=["2026-06-30"])
    frequency: str = Field(default="weekly", examples=["weekly", "daily"])
    dry_run: bool = Field(default=True, description="演示模式不消耗 LLM 额度")


class VerdictRequest(BaseModel):
    verdict: str = Field(..., examples=["adopt", "doubt", "ignore"])
    note: str = ""


VALID_VERDICTS = frozenset({"adopt", "doubt", "ignore"})
VALID_PRESETS = frozenset({"quick", "standard", "deep"})
VALID_FREQUENCIES = frozenset({"weekly", "daily"})


@app.get("/health")
async def health():
    from services.backtest_runner import backtest_supported

    return {
        "status": "ok",
        "service": "trading-analysis-api",
        "mode": get_analysis_mode(),
        "llm_configured": has_llm_key(),
        "backtest_supported": backtest_supported(),
        "default_ticker": DEFAULT_TICKER,
        "queue": job_queue.stats(),
    }


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest, request: Request):
    try:
        ticker = normalize_ticker(req.ticker)
        date = normalize_trade_date(req.date)
        preset = normalize_preset(req.preset)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    job_id = str(uuid.uuid4())
    owner = creation_owner_key(request)
    job = analyzer_service.create_job(job_id, ticker, date, preset, owner_key=owner)
    await job_queue.enqueue(analyzer_service, job)
    return AnalyzeResponse(
        job_id=job_id, ticker=job.ticker, date=job.date, mode=job.mode, preset=job.preset
    )


@app.post("/analyze/batch")
async def analyze_batch(req: BatchAnalyzeRequest, request: Request):
    try:
        date = normalize_trade_date(req.date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    batch_id = new_batch_id()
    jobs = []
    seen: set[str] = set()
    owner = creation_owner_key(request)
    for raw in req.tickers:
        try:
            ticker = normalize_ticker(raw)
        except ValueError as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from exc
        if ticker in seen:
            continue
        seen.add(ticker)
        job_id = str(uuid.uuid4())
        jobs.append(analyzer_service.create_job(job_id, ticker, date, DEFAULT_PRESET, owner_key=owner))

    if not jobs:
        raise HTTPException(status_code=422, detail="无有效 ticker")

    await job_queue.enqueue_batch(analyzer_service, jobs, batch_id=batch_id)
    return {
        "batch_id": batch_id,
        "date": date,
        "jobs": [
            {"job_id": j.job_id, "ticker": j.ticker, "status": j.status}
            for j in jobs
        ],
    }


@app.get("/queue")
async def get_queue():
    from services import db as job_db

    return {"jobs": job_db.list_active_jobs(), "stats": job_queue.stats()}


@app.get("/batches/{batch_id}")
async def get_batch(batch_id: str):
    from services import db as job_db

    jobs = job_db.list_jobs_by_batch(batch_id)
    if not jobs:
        raise HTTPException(status_code=404, detail="Batch not found")
    return {"batch_id": batch_id, "jobs": jobs}


@app.get("/stream/{job_id}")
async def stream(job_id: str, request: Request):
    from services import db as job_db

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))

    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    async def event_generator():
        sent = 0
        while True:
            while sent < len(job.events):
                event = job.events[sent]
                sent += 1
                yield {"event": event.get("type", "message"), "data": json.dumps(event, ensure_ascii=False)}
                await asyncio.sleep(0.05)

            if job.status in ("completed", "failed"):
                if job.status == "completed" and sent >= len(job.events):
                    yield {
                        "event": "complete",
                        "data": json.dumps(
                            {"type": "complete", "agent": "System", "message": "分析完成"},
                            ensure_ascii=False,
                        ),
                    }
                if job.status == "failed" and sent >= len(job.events):
                    yield {
                        "event": "error",
                        "data": json.dumps(
                            {
                                "type": "error",
                                "agent": "System",
                                "message": job.error or "分析失败",
                            },
                            ensure_ascii=False,
                        ),
                    }
                break

            # 长分析期间保持 SSE 连接（避免代理超时）
            yield {
                "comment": "keepalive",
            }
            await asyncio.sleep(0.3)

    return EventSourceResponse(event_generator())


@app.get("/market/{ticker}")
async def market(ticker: str, date: str | None = None):
    try:
        if date:
            normalize_trade_date(date)
        return fetch_market(ticker, date)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


@app.get("/watchlist")
async def get_watchlist(request: Request):
    from services import db as job_db

    owner = owner_key_from_request(request)
    return {"items": job_db.list_watchlist(owner_key=owner)}


@app.post("/watchlist", status_code=201)
async def add_watchlist_item(req: WatchlistRequest, request: Request):
    from services import db as job_db

    try:
        ticker = normalize_ticker(req.ticker)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    owner = creation_owner_key(request)
    item = job_db.add_watchlist(ticker, req.note.strip(), owner_key=owner)
    return {"item": item}


@app.delete("/watchlist/{ticker}")
async def remove_watchlist_item(ticker: str, request: Request):
    from services import db as job_db

    try:
        normalized = normalize_ticker(ticker)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    owner = owner_key_from_request(request)
    item = job_db.get_watchlist_item(normalized, owner_key=owner)
    if not item:
        raise HTTPException(status_code=404, detail="不在自选股中")
    check_resource_access(request, item.get("owner_key"))
    removed = job_db.remove_watchlist(normalized, owner_key=owner)
    if not removed:
        raise HTTPException(status_code=404, detail="不在自选股中")
    return {"ok": True, "ticker": normalized}


@app.get("/dashboard")
async def dashboard(request: Request):
    from services import db as job_db

    owner = owner_key_from_request(request)
    return {
        "active_jobs": job_db.list_active_jobs(limit=10, owner_key=owner),
        "recent_jobs": job_db.list_recent_completed(5, owner_key=owner),
        "watchlist": job_db.list_watchlist(owner_key=owner)[:8],
        "queue": job_queue.stats(),
    }


@app.get("/tickers/{ticker}/timeline")
async def ticker_timeline(ticker: str, request: Request, limit: int = 20):
    from services import db as job_db

    try:
        normalized = normalize_ticker(ticker)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc
    owner = owner_key_from_request(request)
    return {
        "ticker": normalized,
        "items": job_db.list_ticker_timeline(normalized, limit=min(limit, 50), owner_key=owner),
    }


@app.get("/jobs")
async def list_jobs(request: Request, limit: int = 20, ticker: str | None = None):
    from services import db as job_db

    owner = owner_key_from_request(request)
    return {"jobs": job_db.list_jobs(limit=min(limit, 100), ticker=ticker, owner_key=owner)}


@app.get("/jobs/{job_id}")
async def get_job(job_id: str, request: Request):
    from services import db as job_db

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))
    signal = None
    if row.get("report"):
        signal = (row["report"].get("decision") or {}).get("signal")
    return {
        "id": row["id"],
        "ticker": row["ticker"],
        "trade_date": row["trade_date"],
        "status": row["status"],
        "mode": row["mode"],
        "created_at": row["created_at"],
        "completed_at": row.get("completed_at"),
        "duration_sec": row.get("duration_sec"),
        "signal": signal,
    }


@app.get("/reports/{job_id}/verdict")
async def get_report_verdict(job_id: str, request: Request):
    from services import db as job_db

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))

    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    owner = owner_key_from_request(request)
    verdict = job_db.get_verdict(job_id, owner_key=owner)
    return {"verdict": verdict}


@app.post("/reports/{job_id}/verdict")
async def set_report_verdict(job_id: str, req: VerdictRequest, request: Request):
    from services import db as job_db

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))

    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status != "completed":
        raise HTTPException(status_code=400, detail="报告未完成，无法裁决")
    v = req.verdict.strip().lower()
    if v not in VALID_VERDICTS:
        raise HTTPException(status_code=422, detail="verdict 须为 adopt / doubt / ignore")
    owner = creation_owner_key(request)
    saved = job_db.save_verdict(job_id, v, req.note.strip(), owner_key=owner)
    return {"verdict": saved}


@app.get("/reports/{job_id}")
async def get_report(job_id: str, request: Request):
    from services import db as job_db

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))

    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status == "failed":
        return {"job_id": job_id, "status": job.status, "report": None, "error": job.error}
    if job.status != "completed" or not job.report:
        return {"job_id": job_id, "status": job.status, "report": None}
    owner = owner_key_from_request(request)
    return {
        "job_id": job_id,
        "status": job.status,
        "report": job.report_markdown,
        "data": job.report,
        "verdict": job_db.get_verdict(job_id, owner_key=owner),
    }


@app.post("/backtests")
async def create_backtest(req: BacktestRequest, request: Request):
    from services import db as job_db
    from services.backtest_runner import backtest_supported
    from services.backtest_service import backtest_pool_has_capacity, execute_backtest_job

    if not backtest_supported():
        raise HTTPException(status_code=503, detail="回测模块不可用")
    if not backtest_pool_has_capacity():
        raise HTTPException(status_code=429, detail="Backtest pool at capacity")
    if req.frequency not in VALID_FREQUENCIES:
        raise HTTPException(status_code=422, detail="frequency 须为 weekly 或 daily")
    if not req.dry_run and not has_llm_key():
        raise HTTPException(status_code=422, detail="真实回测需配置 LLM API Key")

    try:
        start = normalize_trade_date(req.start_date)
        end = normalize_trade_date(req.end_date)
        tickers = [normalize_ticker(t) for t in req.tickers]
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    backtest_id = str(uuid.uuid4())
    owner = creation_owner_key(request)
    job_db.insert_backtest(
        backtest_id,
        tickers,
        start,
        end,
        req.frequency,
        req.dry_run,
        owner_key=owner,
    )
    asyncio.create_task(
        execute_backtest_job(backtest_id, tickers, start, end, req.frequency, req.dry_run)
    )
    return {
        "id": backtest_id,
        "tickers": tickers,
        "start_date": start,
        "end_date": end,
        "frequency": req.frequency,
        "dry_run": req.dry_run,
        "status": "pending",
    }


@app.get("/backtests")
async def list_backtests(request: Request, limit: int = 20):
    from services import db as job_db

    owner = owner_key_from_request(request)
    return {"backtests": job_db.list_backtests(limit=min(limit, 50), owner_key=owner)}


@app.get("/backtests/{backtest_id}")
async def get_backtest(backtest_id: str, request: Request):
    from services import db as job_db

    row = job_db.get_backtest_row(backtest_id)
    if not row:
        raise HTTPException(status_code=404, detail="Backtest not found")
    check_resource_access(request, row.get("owner_key"))
    return {
        "id": row["id"],
        "tickers": row["tickers"],
        "start_date": row["start_date"],
        "end_date": row["end_date"],
        "frequency": row["frequency"],
        "dry_run": row["dry_run"],
        "status": row["status"],
        "error": row.get("error"),
        "created_at": row["created_at"],
        "completed_at": row.get("completed_at"),
        "duration_sec": row.get("duration_sec"),
        "report": row.get("report"),
    }


@app.post("/reports/{job_id}/share")
async def create_report_share(job_id: str, request: Request):
    from services import db as job_db
    from services.share_service import create_share_link

    row = job_db.get_job_row(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="Job not found")
    check_resource_access(request, row.get("owner_key"))

    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    try:
        return create_share_link("report", job_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/backtests/{backtest_id}/share")
async def create_backtest_share(backtest_id: str, request: Request):
    from services import db as job_db
    from services.share_service import create_share_link

    row = job_db.get_backtest_row(backtest_id)
    if not row:
        raise HTTPException(status_code=404, detail="Backtest not found")
    check_resource_access(request, row.get("owner_key"))
    try:
        return create_share_link("backtest", backtest_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/share/{token}")
async def get_shared_resource(token: str):
    from services.share_service import resolve_share_payload

    try:
        return resolve_share_payload(token)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@app.post("/share/{token}/revoke")
async def revoke_shared_resource(token: str):
    from services.share_service import revoke_share_link

    try:
        revoke_share_link(token)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"ok": True, "token": token}
