import { useState } from 'react'
import { DEFAULT_TICKER, TICKER_HINT } from '../constants'
import type { WatchlistItem } from '../types/api'

type HomeProps = {
  onStart: (ticker: string, date: string) => void
  loading?: boolean
  watchlist?: WatchlistItem[]
}

function todayLocal(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function Home({ onStart, loading, watchlist = [] }: HomeProps) {
  const [ticker, setTicker] = useState(DEFAULT_TICKER)
  const [date, setDate] = useState(todayLocal)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    onStart(ticker.trim().toUpperCase(), date)
  }

  return (
    <section className="panel home-panel">
      <header className="hero-header">
        <h1>智能投研分析</h1>
        <p className="subtitle">
          基于 TradingAgents 多智能体引擎，输入代码即可启动深度分析。
        </p>
        <ul className="feature-hints" aria-label="能力说明">
          <li>10 阶段 Agent 协作</li>
          <li>A 股 / 港股 / 美股</li>
          <li>结构化研报输出</li>
        </ul>
      </header>

      {watchlist.length > 0 && (
        <div className="watchlist-chips" aria-label="自选股快捷入口">
          <span className="chips-label">自选股</span>
          {watchlist.map((item) => (
            <button
              key={item.id}
              type="button"
              className="watchlist-chip"
              onClick={() => setTicker(item.ticker)}
            >
              {item.ticker}
              {item.note ? ` · ${item.note}` : ''}
            </button>
          ))}
        </div>
      )}

      <form className="analysis-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>股票代码</span>
          <input
            type="text"
            placeholder={TICKER_HINT}
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            autoComplete="off"
          />
          <small>后缀 .SS / .SZ / .HK 或美股 ticker</small>
        </label>

        <label className="field">
          <span>分析日期</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>

        <button type="submit" className="btn-primary" disabled={loading || !ticker.trim()}>
          {loading ? '启动中…' : '开始分析'}
        </button>
      </form>
    </section>
  )
}
