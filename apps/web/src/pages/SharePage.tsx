import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchShare } from '../api/client'
import { BacktestMetrics, formatSignedPercent } from '../components/BacktestMetrics'
import { ReportViewer } from '../components/ReportViewer'
import { humanizeError } from '../utils/errors'
import type { SharePayload } from '../types/api'

export function SharePage() {
  const { token } = useParams<{ token: string }>()
  const [payload, setPayload] = useState<SharePayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    fetchShare(token)
      .then(setPayload)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))
  }, [token])

  if (!token) return null

  if (error) {
    return (
      <div className="app share-page">
        <main className="main">
          <section className="panel">
            <p className="empty">{error}</p>
            <Link to="/" className="btn-ghost">
              返回首页
            </Link>
          </section>
        </main>
      </div>
    )
  }

  if (!payload) {
    return (
      <div className="app share-page">
        <main className="main">
          <p className="empty">加载分享内容…</p>
        </main>
      </div>
    )
  }

  return (
    <div className="app share-page">
      <header className="share-banner" role="note">
        <span>只读分享 · 仅供研究，不构成投资建议</span>
        <Link to="/">打开完整应用</Link>
      </header>
      <main className="main">
        {payload.type === 'report' && payload.report && (
          <ReportViewer
            readOnly
            jobId={payload.resource_id}
            ticker={payload.ticker ?? '—'}
            report={payload.report}
            meta={payload.data?.meta}
            data={payload.data}
            tradeDate={payload.trade_date ?? payload.data?.meta?.date}
            onReset={() => undefined}
          />
        )}

        {payload.type === 'backtest' && payload.report && (
          <section className="panel">
            <header className="panel-header">
              <div>
                <h2>{payload.tickers?.join(', ')} · 回测分享</h2>
                <p className="subtitle-sm">
                  {payload.start_date} → {payload.end_date} · {payload.frequency}
                </p>
              </div>
            </header>
            <BacktestMetrics report={payload.report} />
            <div className="compare-metrics-table-wrap">
              <table className="compare-metrics-table backtest-trades-table">
                <thead>
                  <tr>
                    <th>日期</th>
                    <th>标的</th>
                    <th>信号</th>
                    <th>实现收益</th>
                  </tr>
                </thead>
                <tbody>
                  {(payload.report.trades ?? []).map((trade) => (
                    <tr key={`${trade.ticker}-${trade.decision_date}`}>
                      <td>{trade.decision_date}</td>
                      <td className="mono">{trade.ticker}</td>
                      <td>{trade.recommendation?.signal ?? '—'}</td>
                      <td>{formatSignedPercent(trade.realised_return)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  )
}
