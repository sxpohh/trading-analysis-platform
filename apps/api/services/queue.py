"""Sequential job queue for batch analysis (W-12)."""

from __future__ import annotations

import asyncio
import logging
import uuid
from typing import TYPE_CHECKING

from services import db as job_db

if TYPE_CHECKING:
    from services.analyzer import AnalysisJob, AnalyzerService

logger = logging.getLogger(__name__)


class JobQueue:
    def __init__(self) -> None:
        self._pending: list[str] = []
        self._lock = asyncio.Lock()
        self._worker_task: asyncio.Task | None = None

    def stats(self) -> dict[str, int]:
        active = job_db.list_active_jobs(limit=100)
        queued = sum(1 for j in active if j["status"] == "queued")
        running = sum(1 for j in active if j["status"] in ("running", "pending"))
        return {"queued": queued, "running": running, "total_active": len(active)}

    async def enqueue(self, analyzer: AnalyzerService, job: AnalysisJob) -> None:
        async with self._lock:
            self._pending.append(job.job_id)
            self._ensure_worker(analyzer)

    async def enqueue_batch(
        self,
        analyzer: AnalyzerService,
        jobs: list[AnalysisJob],
        *,
        batch_id: str,
    ) -> None:
        async with self._lock:
            for i, job in enumerate(jobs):
                job.batch_id = batch_id
                job_db.set_job_batch(job.job_id, batch_id)
                if i > 0:
                    job.status = "queued"
                    job_db.update_job(job.job_id, status="queued")
                self._pending.append(job.job_id)
            self._ensure_worker(analyzer)

    def _ensure_worker(self, analyzer: AnalyzerService) -> None:
        if self._worker_task is None or self._worker_task.done():
            self._worker_task = asyncio.create_task(self._worker(analyzer))

    async def _worker(self, analyzer: AnalyzerService) -> None:
        while True:
            async with self._lock:
                if not self._pending:
                    return
                job_id = self._pending.pop(0)

            job = analyzer.get_job(job_id)
            if not job:
                continue
            if job.status == "queued":
                job.status = "pending"
            try:
                await analyzer.run_analysis(job)
            except Exception as exc:
                logger.exception("Queue worker failed for job %s", job_id)
                err_msg = str(exc)
                job_db.update_job(job_id, status="failed", error=err_msg)
                if job:
                    job.status = "failed"
                    job.error = err_msg
                    job.events.append(
                        {
                            "type": "error",
                            "agent": "System",
                            "message": err_msg,
                        }
                    )
                    job_db.save_job_events(job_id, job.events)


    async def rehydrate_queued(self, analyzer: AnalyzerService) -> int:
        """Re-enqueue jobs left in queued state after API restart."""
        count = 0
        for job_id in job_db.list_queued_job_ids():
            job = analyzer.get_job(job_id)
            if not job or job.status != "queued":
                continue
            async with self._lock:
                if job_id not in self._pending:
                    self._pending.append(job_id)
                    count += 1
            self._ensure_worker(analyzer)
        return count


job_queue = JobQueue()


def new_batch_id() -> str:
    return str(uuid.uuid4())
