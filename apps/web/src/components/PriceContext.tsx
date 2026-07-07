import { useEffect, useState } from 'react'
import { fetchMarket } from '../api/client'
import type { TradeDecision } from '../types/api'

type PriceContextProps = {
  ticker: string
  decision?: TradeDecision | null
}

function pctDiff(from: number, to: number): string {
  const p = ((to - from) / from) * 100
  const sign = p >= 0 ? '+' : ''
  return `${sign}${p.toFixed(1)}%`
}

export function PriceContext({ ticker, decision }: PriceContextProps) {
  const [lastPrice, setLastPrice] = useState<number | null>(null)
  const [asOf, setAsOf] = useState<string | null>(null)
  const [source, setSource] = useState<string | null>(null)

  useEffect(() => {
    fetchMarket(ticker)
      .then((m) => {
        setLastPrice(m.last_price)
        setAsOf(m.as_of ?? null)
        setSource(m.source ?? null)
      })
      .catch(() => {
        setLastPrice(null)
      })
  }, [ticker])

  if (lastPrice == null) return null

  const target = decision?.target_price
  const stop = decision?.stop_loss

  return (
    <div className="price-context" aria-label="现价对照">
      <div className="price-context-row">
        <span className="price-context-label">现价</span>
        <span className="price-context-value">{lastPrice}</span>
        {asOf && <span className="price-context-asof">截至 {asOf}</span>}
        {source && <span className="price-context-source">{source}</span>}
      </div>
      <div className="price-context-row">
        {typeof target === 'number' && (
          <span>距目标 {pctDiff(lastPrice, target)}</span>
        )}
        {typeof stop === 'number' && <span>距止损 {pctDiff(lastPrice, stop)}</span>}
      </div>
    </div>
  )
}
