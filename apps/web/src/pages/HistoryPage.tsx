import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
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

const SIGNAL_FILTERS = ['ALL', 'BUY', 'SELL', 'HOLD'] as const

export function HistoryPage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [filter, setFilter] = useState('')
  const [signalFilter, setSignalFilter] = useState<(typeof SIGNAL_FILTERS)[number]>('ALL')
  const [selected, setSelected] = useState<string[]>([])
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
    return jobs.filter((j) => {
      if (q && !j.ticker.toUpperCase().includes(q)) return false
      if (signalFilter !== 'ALL' && j.signal !== signalFilter) return false
      return true
    })
  }, [jobs, filter, signalFilter])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const handleCompare = () => {
    if (selected.length !== 2) return
    navigate(`/history/compare?a=${selected[0]}&b=${selected[1]}`)
  }

  return (
    <section className="panel history-panel">
      <header className="panel-header">
        <div>
          <h2>分析历史</h2>
          <p className="subtitle-sm">最近 {jobs.length} 条 · 勾选 2 条可对比</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={selected.length !== 2}
          onClick={handleCompare}
        >
          对比选中
        </button>
      </header>

      <div className="history-filters">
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

        <div className="signal-filters" role="group" aria-label="信号筛选">
          {SIGNAL_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              className={`report-tab${signalFilter === s ? ' active' : ''}`}
              onClick={() => setSignalFilter(s)}
            >
              {s === 'ALL' ? '全部' : s}
            </button>
          ))}
        </div>
      </div>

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
                <th aria-label="选择" />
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
                  <td>
                    {job.status === 'completed' && (
                      <input
                        type="checkbox"
                        checked={selected.includes(job.id)}
                        onChange={() => toggleSelect(job.id)}
                        aria-label={`选择 ${job.ticker} ${job.trade_date}`}
                      />
                    )}
                  </td>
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
