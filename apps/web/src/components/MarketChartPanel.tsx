import { useEffect, useState } from 'react'
import { fetchMarket } from '../api/client'
import type { MarketResponse } from '../types/api'
import { CandlestickChart } from './CandlestickChart'

type MarketChartPanelProps = {
  ticker: string
  tradeDate?: string | null
  targetPrice?: number | null
  stopLoss?: number | null
}

export function MarketChartPanel({ ticker, tradeDate, targetPrice, stopLoss }: MarketChartPanelProps) {
  const [data, setData] = useState<MarketResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!ticker) return
    setLoading(true)
    setError(null)
    fetchMarket(ticker, tradeDate ?? undefined)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : '行情加载失败'))
      .finally(() => setLoading(false))
  }, [ticker, tradeDate])

  return (
    <section className="market-chart-panel" aria-label="K 线上下文">
      <header className="market-chart-header">
        <div>
          <h3 className="market-chart-title">
            {data ? `${data.name} · ${data.ticker}` : ticker}
          </h3>
          {data?.last_price != null && (
            <p className="market-chart-price">
              最新 {data.last_price} {data.currency}
            </p>
          )}
          {data?.as_of && <span className="market-marker-badge">行情 {data.as_of}</span>}
        </div>
        {tradeDate && <span className="market-marker-badge">分析日 {tradeDate}</span>}
      </header>

      {loading && <p className="empty">加载 K 线…</p>}
      {error && <p className="empty">{error}</p>}
      {data && !error && (
        <CandlestickChart
          candles={data.candles}
          markerDate={tradeDate ?? data.marker_date}
          targetPrice={targetPrice}
          stopLoss={stopLoss}
        />
      )}
    </section>
  )
}
