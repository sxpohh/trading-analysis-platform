import { useState } from 'react'
import { DEFAULT_TICKER, TICKER_HINT } from '../constants'
import type { AnalysisPreset, WatchlistItem } from '../types/api'

const PRESETS: { id: AnalysisPreset; label: string; hint: string }[] = [
  { id: 'quick', label: '快速', hint: '少轮辩论，约 2–5 分钟' },
  { id: 'standard', label: '标准', hint: '完整流程，约 8–15 分钟' },
  { id: 'deep', label: '深度', hint: '全阶段辩论，约 15–25 分钟' },
]

type HomeProps = {
  onStart: (ticker: string, date: string, preset: AnalysisPreset) => void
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
  const [preset, setPreset] = useState<AnalysisPreset>('standard')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    onStart(ticker.trim().toUpperCase(), date, preset)
  }

  return (
    <section className="panel home-panel">
      <header className="hero-header">
        <p className="subtitle-sm">Multi-Agent Analysis</p>
        <h1>智能投研分析</h1>
        <p className="subtitle">
          TradingAgents 多智能体协作引擎 — 输入代码，获取结构化研报与决策摘要。
        </p>
        <ul className="feature-hints" aria-label="能力说明">
          <li>10 Agents</li>
          <li>CN · HK · US</li>
          <li>Structured Output</li>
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

        <fieldset className="preset-fieldset">
          <legend>分析预设</legend>
          <div className="preset-options">
            {PRESETS.map((p) => (
              <label key={p.id} className={`preset-option${preset === p.id ? ' active' : ''}`}>
                <input
                  type="radio"
                  name="preset"
                  value={p.id}
                  checked={preset === p.id}
                  onChange={() => setPreset(p.id)}
                />
                <span className="preset-label">{p.label}</span>
                <span className="preset-hint">{p.hint}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <button type="submit" className="btn-primary" disabled={loading || !ticker.trim()}>
          {loading ? '启动中…' : '开始分析'}
        </button>
      </form>
    </section>
  )
}
