import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addToWatchlist, fetchWatchlist, removeFromWatchlist, startAnalysis } from '../api/client'
import type { WatchlistItem } from '../types/api'

function todayLocal(): string {
  const d = new Date()
  return d.toISOString().slice(0, 10)
}

export function WatchlistPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [ticker, setTicker] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const reload = () =>
    fetchWatchlist()
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [])

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    setError(null)
    try {
      await addToWatchlist(ticker.trim(), note.trim())
      setTicker('')
      setNote('')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加失败')
    }
  }

  const handleRemove = async (symbol: string) => {
    setBusy(symbol)
    try {
      await removeFromWatchlist(symbol)
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
    } finally {
      setBusy(null)
    }
  }

  const handleAnalyze = async (symbol: string) => {
    setBusy(symbol)
    try {
      const res = await startAnalysis(symbol, todayLocal())
      navigate(`/run/${res.job_id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : '启动分析失败')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="panel watchlist-panel">
      <header className="panel-header">
        <div>
          <h2>自选股</h2>
          <p className="subtitle-sm">管理关注标的，一键发起分析</p>
        </div>
      </header>

      <form className="watchlist-form" onSubmit={handleAdd}>
        <label className="field">
          <span>股票代码</span>
          <input
            type="text"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            placeholder="000021.SZ"
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span>备注（可选）</span>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="深科技"
          />
        </label>
        <button type="submit" className="btn-primary">
          添加
        </button>
      </form>

      {error && <p className="empty">{error}</p>}
      {loading && <p className="empty">加载中…</p>}

      {!loading && items.length === 0 && (
        <p className="empty">还没有自选股，在上方添加或从报告页「加入自选」。</p>
      )}

      {!loading && items.length > 0 && (
        <ul className="watchlist-list">
          {items.map((item) => (
            <li key={item.id} className="watchlist-row">
              <div>
                <span className="mono watchlist-ticker">{item.ticker}</span>
                {item.note && <span className="watchlist-note">{item.note}</span>}
              </div>
              <div className="watchlist-actions">
                <button
                  type="button"
                  className="btn-ghost"
                  disabled={busy === item.ticker}
                  onClick={() => handleAnalyze(item.ticker)}
                >
                  分析
                </button>
                <button
                  type="button"
                  className="btn-ghost danger"
                  disabled={busy === item.ticker}
                  onClick={() => handleRemove(item.ticker)}
                >
                  删除
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
