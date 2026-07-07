import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  addToWatchlist,
  fetchWatchlist,
  removeFromWatchlist,
  startAnalysis,
  startBatchAnalysis,
} from '../api/client'
import { EthicsDisclaimer } from '../components/EthicsDisclaimer'
import { useLaunchAnalysis } from '../hooks/useLaunchAnalysis'
import type { WatchlistItem } from '../types/api'

function todayLocal(): string {
  const d = new Date()
  return d.toISOString().slice(0, 10)
}

export function WatchlistPage() {
  const navigate = useNavigate()
  const { runGated, launching, ethicsOpen, confirmEthics, cancelEthics } = useLaunchAnalysis()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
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

  const toggleSelect = (symbol: string) => {
    setSelected((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol],
    )
  }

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
      setSelected((prev) => prev.filter((s) => s !== symbol))
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
    } finally {
      setBusy(null)
    }
  }

  const handleAnalyze = async (symbol: string) => {
    setBusy(symbol)
    setError(null)
    try {
      await runGated(async () => {
        const res = await startAnalysis(symbol, todayLocal())
        navigate(`/run/${res.job_id}`)
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '启动分析失败')
    } finally {
      setBusy(null)
    }
  }

  const handleBatchAnalyze = async () => {
    if (selected.length === 0) return
    setBusy('batch')
    setError(null)
    try {
      await runGated(async () => {
        const res = await startBatchAnalysis(selected, todayLocal())
        const first = res.jobs[0]
        if (first) {
          navigate(`/run/${first.job_id}`)
        } else {
          navigate('/queue')
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量分析启动失败')
    } finally {
      setBusy(null)
    }
  }

  return (
    <section className="panel watchlist-panel">
      <header className="panel-header">
        <div>
          <h2>自选股</h2>
          <p className="subtitle-sm">勾选多只标的可批量排队分析</p>
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={selected.length === 0 || busy === 'batch' || launching}
          onClick={handleBatchAnalyze}
        >
          批量分析 ({selected.length})
        </button>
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
              <label className="watchlist-check">
                <input
                  type="checkbox"
                  checked={selected.includes(item.ticker)}
                  onChange={() => toggleSelect(item.ticker)}
                />
                <span className="mono watchlist-ticker">{item.ticker}</span>
                {item.note && <span className="watchlist-note">{item.note}</span>}
              </label>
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

      <EthicsDisclaimer open={ethicsOpen} onConfirm={confirmEthics} onCancel={cancelEthics} />
    </section>
  )
}
