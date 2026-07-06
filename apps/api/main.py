"""Trading Analysis API — FastAPI backend."""

from __future__ import annotations

import asyncio
import json
import uuid
from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sse_starlette.sse import EventSourceResponse

from services.analyzer import analyzer_service

load_dotenv()


@asynccontextmanager
async def lifespan(app: FastAPI):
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


class AnalyzeRequest(BaseModel):
    ticker: str = Field(..., examples=["AAPL", "600519.SS", "0700.HK"])
    date: str = Field(..., examples=["2026-07-06"])


class AnalyzeResponse(BaseModel):
    job_id: str
    ticker: str
    date: str


@app.get("/health")
async def health():
    return {"status": "ok", "service": "trading-analysis-api"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(req: AnalyzeRequest, background_tasks: BackgroundTasks):
    job_id = str(uuid.uuid4())
    job = analyzer_service.create_job(job_id, req.ticker.strip(), req.date)
    background_tasks.add_task(analyzer_service.run_analysis, job)
    return AnalyzeResponse(job_id=job_id, ticker=job.ticker, date=job.date)


@app.get("/stream/{job_id}")
async def stream(job_id: str):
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
                await asyncio.sleep(0.15)

            if job.status == "completed":
                if sent >= len(job.events):
                    yield {
                        "event": "complete",
                        "data": json.dumps({"type": "complete", "agent": "System", "message": "分析完成"}, ensure_ascii=False),
                    }
                break

            await asyncio.sleep(0.3)

    return EventSourceResponse(event_generator())


@app.get("/reports/{job_id}")
async def get_report(job_id: str):
    job = analyzer_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status != "completed" or not job.report:
        return {"job_id": job_id, "status": job.status, "report": None}
    return {"job_id": job_id, "status": job.status, "report": job.report}
