import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDashboard } from '../api/client'
import { EthicsDisclaimer } from '../components/EthicsDisclaimer'
import { Home } from '../components/Home'
import { useLaunchAnalysis } from '../hooks/useLaunchAnalysis'
import { useGsapReveal } from '../hooks/useGsapReveal'
import { humanizeError } from '../utils/errors'
import type { AnalysisPreset, DashboardResponse } from '../types/api'

function verdictLabel(v: string | null | undefined): string {
  if (v === 'adopt') return '已采纳'
  if (v === 'doubt') return '存疑'
  if (v === 'ignore') return '已忽略'
  return '—'
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { launch, launching, ethicsOpen, confirmEthics, cancelEthics } = useLaunchAnalysis()
  const dashboardRef = useGsapReveal<HTMLDivElement>({ selector: '[data-reveal]', stagger: 0.09 })

  const reload = () =>
    fetchDashboard()
      .then(setData)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useEffect(() => {
    reload()
    const t = setInterval(reload, 8000)
    return () => clearInterval(t)
  }, [])

  const handleStart = async (ticker: string, date: string, preset: AnalysisPreset) => {
    setError(null)
    try {
      await launch(ticker, date, preset)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '分析启动失败'
      setError(humanizeError(msg))
    }
  }

  return (
    <div className="dashboard" ref={dashboardRef}>
      <header className="dashboard-hero" data-reveal>
        <p className="subtitle-sm">Morning Brief</p>
        <h1>投研工作台</h1>
        <p className="subtitle">进行中任务、最近结论与自选一览 — 三分钟内判断该不该动</p>
      </header>

      {error && (
        <div className="error-banner page-error" role="alert" data-reveal>
          {error}
        </div>
      )}

      {data && data.active_jobs.length > 0 && (
        <section className="dashboard-section" data-reveal>
          <h2 className="section-title">进行中</h2>
          <ul className="dashboard-cards">
            {data.active_jobs.map((j) => (
              <li key={j.id}>
                <Link to={`/run/${j.id}`} className="dashboard-card">
                  <span className="mono">{j.ticker}</span>
                  <span className="status-pill status-running">{j.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.recent_jobs.length > 0 && (
        <section className="dashboard-section" data-reveal>
          <h2 className="section-title">最近结论</h2>
          <ul className="dashboard-cards">
            {data.recent_jobs.map((j) => (
              <li key={j.id}>
                <Link to={`/report/${j.id}`} className="dashboard-card">
                  <span className="mono">{j.ticker}</span>
                  {j.signal && (
                    <span className={`signal-pill signal-${(j.signal ?? 'hold').toLowerCase()}`}>
                      {j.signal}
                    </span>
                  )}
                  <span className="text-muted">{verdictLabel(j.verdict)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.watchlist.length > 0 && (
        <section className="dashboard-section" data-reveal>
          <h2 className="section-title">自选快照</h2>
          <ul className="watchlist-snapshot">
            {data.watchlist.map((item) => (
              <li key={item.id} className="watchlist-snapshot-row">
                <div className="watchlist-snapshot-main">
                  <span className="mono">{item.ticker}</span>
                  {item.note && <span className="text-muted">{item.note}</span>}
                  {item.last_signal ? (
                    <span className={`signal-pill signal-${item.last_signal.toLowerCase()}`}>
                      {item.last_signal}
                    </span>
                  ) : (
                    <span className="text-muted">未分析</span>
                  )}
                </div>
                <div className="watchlist-snapshot-actions">
                  {item.last_job_id && (
                    <Link to={`/report/${item.last_job_id}`} className="table-link">
                      上次报告
                    </Link>
                  )}
                  <button
                    type="button"
                    className="btn-ghost"
                    disabled={launching}
                    onClick={() => {
                      const d = new Date()
                      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                      handleStart(item.ticker, date, 'standard')
                    }}
                  >
                    再分析
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="dashboard-section" data-reveal>
        <h2 className="section-title">发起分析</h2>
        <Home onStart={handleStart} loading={launching} watchlist={data?.watchlist ?? []} />
      </section>

      <EthicsDisclaimer open={ethicsOpen} onConfirm={confirmEthics} onCancel={cancelEthics} />
    </div>
  )
}
