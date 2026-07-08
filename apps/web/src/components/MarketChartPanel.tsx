import { useEffect, useState } from 'react'
import { fetchMarket } from '@/api/client'
import type { MarketResponse } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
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
    <Card className="overflow-hidden" aria-label="K 线上下文">
      <CardHeader className="flex flex-row items-start justify-between gap-4 pb-3">
        <div className="space-y-1">
          <CardTitle className="text-base">
            {data ? `${data.name} · ${data.ticker}` : ticker}
          </CardTitle>
          {data?.last_price != null && (
            <p className="text-sm text-muted-foreground">
              最新 <span className="font-mono font-bold text-foreground">{data.last_price}</span>{' '}
              {data.currency}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-1.5">
          {data?.source && (
            <Badge variant="outline">
              {data.source === 'akshare' ? '行情 AKShare' : `行情 ${data.source}`}
            </Badge>
          )}
          {data?.as_of && <Badge variant="outline">行情 {data.as_of}</Badge>}
          {tradeDate && <Badge variant="secondary">分析日 {tradeDate}</Badge>}
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {loading && (
          <div className="space-y-2" aria-busy="true">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-48 w-full" />
          </div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {data && !error && (
          <CandlestickChart
            candles={data.candles}
            markerDate={tradeDate ?? data.marker_date}
            targetPrice={targetPrice}
            stopLoss={stopLoss}
          />
        )}
      </CardContent>
    </Card>
  )
}
