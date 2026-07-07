import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchQueue } from '../api/client'
import type { QueueJob, QueueStats } from '../types/api'

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '准备中',
    queued: '排队中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

export function QueuePage() {
  const [jobs, setJobs] = useState<QueueJob[]>([])
  const [stats, setStats] = useState<QueueStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = () =>
    fetchQueue()
      .then((res) => {
        setJobs(res.jobs)
        setStats(res.stats)
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))

  useEffect(() => {
    reload()
    const timer = setInterval(reload, 4000)
    return () => clearInterval(timer)
  }, [])

  return (
    <section className="panel queue-panel">
      <header className="panel-header">
        <div>
          <h2>任务队列</h2>
          <p className="subtitle-sm">
            {stats
              ? `运行中 ${stats.running} · 排队 ${stats.queued}`
              : '批量分析按顺序执行'}
          </p>
        </div>
        <button type="button" className="btn-ghost" onClick={() => reload()}>
          刷新
        </button>
      </header>

      {error && <p className="empty">{error}</p>}

      {jobs.length === 0 && !error && (
        <p className="empty">当前没有进行中的任务。可在自选股页发起批量分析。</p>
      )}

      {jobs.length > 0 && (
        <ul className="queue-list">
          {jobs.map((job) => (
            <li key={job.id} className="queue-row">
              <div>
                <span className="mono">{job.ticker}</span>
                <span className="text-muted"> · {job.trade_date}</span>
                {job.batch_id && (
                  <span className="batch-tag">批次</span>
                )}
              </div>
              <span className={`status-pill status-${job.status}`}>
                {statusLabel(job.status)}
              </span>
              {(job.status === 'running' || job.status === 'pending') && (
                <Link to={`/run/${job.id}`} className="table-link">
                  查看
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
