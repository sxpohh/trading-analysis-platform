import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createBacktest, fetchBacktest, fetchBacktests } from '../api/client'
import { BacktestMetrics, formatSignedPercent } from '../components/BacktestMetrics'
import { ShareLinkButton } from '../components/ShareLinkButton'
import { DEFAULT_TICKER } from '../constants'
import { humanizeError } from '../utils/errors'
import type { BacktestDetail, BacktestListItem } from '../types/api'

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '准备中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

function defaultEndDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function defaultStartDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 28)
  return d.toISOString().slice(0, 10)
}

export function BacktestsPage() {
  const { backtestId } = useParams<{ backtestId?: string }>()
  const navigate = useNavigate()
  const [items, setItems] = useState<BacktestListItem[]>([])
  const [detail, setDetail] = useState<BacktestDetail | null>(null)
  const [ticker, setTicker] = useState(DEFAULT_TICKER)
  const [startDate, setStartDate] = useState(defaultStartDate)
  const [endDate, setEndDate] = useState(defaultEndDate)
  const [dryRun, setDryRun] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reloadList = () =>
    fetchBacktests()
      .then((res) => setItems(res.backtests))
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useEffect(() => {
    reloadList()
    const timer = setInterval(reloadList, 5000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!backtestId) {
      setDetail(null)
      return
    }
    fetchBacktest(backtestId)
      .then(setDetail)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载详情失败')))
  }, [backtestId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const created = await createBacktest({
        tickers: [ticker.trim().toUpperCase()],
        start_date: startDate,
        end_date: endDate,
        frequency: 'weekly',
        dry_run: dryRun,
      })
      await reloadList()
      navigate(`/backtests/${created.id}`)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '启动回测失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="backtests-layout">
      <section className="panel">
        <header className="panel-header">
          <div>
            <h2>策略回测</h2>
            <p className="subtitle-sm">复用 TradingAgents harness · 默认演示模式不消耗 API</p>
          </div>
        </header>

        <form className="backtest-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>标的</span>
            <input value={ticker} onChange={(e) => setTicker(e.target.value)} />
          </label>
          <label className="field">
            <span>开始日期</span>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="field">
            <span>结束日期</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </label>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={dryRun}
              onChange={(e) => setDryRun(e.target.checked)}
            />
            <span>演示模式（dry run，推荐）</span>
          </label>
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? '提交中…' : '开始回测'}
          </button>
        </form>

        {error && <p className="empty">{error}</p>}

        <h3 className="section-title">历史回测</h3>
        <ul className="backtest-list">
          {items.length === 0 && <li className="empty">暂无回测记录</li>}
          {items.map((item) => (
            <li key={item.id}>
              <Link
                to={`/backtests/${item.id}`}
                className={`backtest-list-item${backtestId === item.id ? ' active' : ''}`}
              >
                <span className="mono">{item.tickers.join(', ')}</span>
                <span className="text-muted">
                  {item.start_date} → {item.end_date}
                </span>
                <span className={`status-pill status-${item.status}`}>{statusLabel(item.status)}</span>
                {item.summary?.total_return != null && (
                  <span>{formatSignedPercent(item.summary.total_return)}</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="panel backtest-detail-panel">
        {!backtestId && <p className="empty">选择左侧回测记录查看详情</p>}
        {backtestId && !detail && <p className="empty">加载详情…</p>}
        {detail && (
          <>
            <header className="panel-header">
              <div>
                <h2>{detail.tickers.join(', ')} 回测报告</h2>
                <p className="subtitle-sm">
                  {detail.start_date} → {detail.end_date} · {detail.frequency} ·{' '}
                  {detail.dry_run ? '演示' : '真实 LLM'}
                  {detail.duration_sec != null ? ` · ${detail.duration_sec}s` : ''}
                </p>
              </div>
              <span className={`status-pill status-${detail.status}`}>
                {statusLabel(detail.status)}
              </span>
              {detail.status === 'completed' && (
                <ShareLinkButton resourceType="backtest" resourceId={detail.id} />
              )}
            </header>

            {detail.error && <p className="empty">{detail.error}</p>}

            {detail.report && (
              <>
                <BacktestMetrics report={detail.report} />
                <div className="compare-metrics-table-wrap">
                  <table className="compare-metrics-table backtest-trades-table">
                    <thead>
                      <tr>
                        <th>日期</th>
                        <th>标的</th>
                        <th>信号</th>
                        <th>实现收益</th>
                        <th>备注</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detail.report.trades ?? []).map((trade) => (
                        <tr key={`${trade.ticker}-${trade.decision_date}`}>
                          <td>{trade.decision_date}</td>
                          <td className="mono">{trade.ticker}</td>
                          <td>{trade.recommendation?.signal ?? '—'}</td>
                          <td>{formatSignedPercent(trade.realised_return)}</td>
                          <td>{trade.notes || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {detail.status === 'running' && <p className="empty">回测运行中，页面将自动刷新…</p>}
          </>
        )}
      </section>
    </div>
  )
}
