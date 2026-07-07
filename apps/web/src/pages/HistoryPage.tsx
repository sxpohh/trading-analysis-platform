import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchJobs } from '../api/client'
import type { JobSummary } from '../types/api'

function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return iso
  }
}

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const total = Math.round(seconds)
  if (total < 60) return `${total} 秒`
  return `${Math.floor(total / 60)} 分 ${total % 60} 秒`
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '排队中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

function signalClass(signal: string | null | undefined): string {
  if (signal === 'BUY') return 'signal-buy'
  if (signal === 'SELL') return 'signal-sell'
  return 'signal-hold'
}

export function HistoryPage() {
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    fetchJobs()
      .then((res) => setJobs(res.jobs))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = filter.trim().toUpperCase()
    if (!q) return jobs
    return jobs.filter((j) => j.ticker.toUpperCase().includes(q))
  }, [jobs, filter])

  return (
    <section className="panel history-panel">
      <header className="panel-header">
        <div>
          <h2>分析历史</h2>
          <p className="subtitle-sm">最近 {jobs.length} 条任务记录</p>
        </div>
      </header>

      <label className="field history-filter">
        <span>筛选代码</span>
        <input
          type="text"
          placeholder="如 000021.SZ"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          autoComplete="off"
        />
      </label>

      {loading && <p className="empty">加载中…</p>}
      {error && <p className="empty">{error}</p>}

      {!loading && !error && filtered.length === 0 && (
        <p className="empty">暂无历史记录，去首页发起第一次分析吧。</p>
      )}

      {!loading && !error && filtered.length > 0 && (
        <div className="history-table-wrap">
          <table className="history-table">
            <thead>
              <tr>
                <th>代码</th>
                <th>分析日</th>
                <th>信号</th>
                <th>状态</th>
                <th>耗时</th>
                <th>创建时间</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((job) => (
                <tr key={job.id}>
                  <td className="mono">{job.ticker}</td>
                  <td>{job.trade_date}</td>
                  <td>
                    {job.signal ? (
                      <span className={`signal-pill ${signalClass(job.signal)}`}>{job.signal}</span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <span className={`status-pill status-${job.status}`}>
                      {statusLabel(job.status)}
                    </span>
                  </td>
                  <td>{formatDuration(job.duration_sec)}</td>
                  <td>{formatTime(job.created_at)}</td>
                  <td>
                    {job.status === 'completed' ? (
                      <Link to={`/report/${job.id}`} className="table-link">
                        查看
                      </Link>
                    ) : job.status === 'running' || job.status === 'pending' ? (
                      <Link to={`/run/${job.id}`} className="table-link">
                        继续
                      </Link>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
