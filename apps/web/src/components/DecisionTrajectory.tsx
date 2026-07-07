import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchTickerTimeline } from '../api/client'
import type { TickerTimelineItem } from '../types/api'

type DecisionTrajectoryProps = {
  ticker: string
  currentJobId?: string
}

function verdictLabel(v: string | null | undefined): string {
  if (v === 'adopt') return '已采纳'
  if (v === 'doubt') return '存疑'
  if (v === 'ignore') return '已忽略'
  return ''
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return iso.slice(0, 10)
  } catch {
    return iso
  }
}

export function DecisionTrajectory({ ticker, currentJobId }: DecisionTrajectoryProps) {
  const [items, setItems] = useState<TickerTimelineItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ticker) return
    fetchTickerTimeline(ticker)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
  }, [ticker])

  if (error) return <p className="empty">{error}</p>
  if (items.length <= 1) return null

  return (
    <section className="decision-trajectory" aria-label="历史决策轨迹">
      <h3 className="section-title">历史轨迹 · {ticker}</h3>
      <ol className="trajectory-list">
        {items.map((item) => (
          <li
            key={item.id}
            className={`trajectory-item${item.id === currentJobId ? ' current' : ''}`}
          >
            <div className="trajectory-meta">
              <span className="mono">{formatDate(item.trade_date)}</span>
              {item.signal && (
                <span className={`signal-pill signal-${item.signal.toLowerCase()}`}>
                  {item.signal}
                </span>
              )}
              {item.preset && item.preset !== 'standard' && (
                <span className="preset-badge">{item.preset}</span>
              )}
            </div>
            {verdictLabel(item.verdict) && (
              <span className="trajectory-verdict">{verdictLabel(item.verdict)}</span>
            )}
            {item.verdict_note && <p className="trajectory-note">{item.verdict_note}</p>}
            {item.id !== currentJobId && (
              <Link to={`/report/${item.id}`} className="table-link">
                查看报告
              </Link>
            )}
          </li>
        ))}
      </ol>
    </section>
  )
}
