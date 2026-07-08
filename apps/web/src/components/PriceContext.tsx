import { useEffect, useState } from 'react'
import { fetchMarket } from '@/api/client'
import { formatPrice } from '@/lib/format'
import type { TradeDecision } from '@/types/api'
import { Card, CardContent } from '@/components/ui/card'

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
    <Card size="sm" aria-label="现价对照">
      <CardContent className="space-y-2 py-4 text-sm">
        <div className="flex flex-wrap items-baseline gap-2">
          <span className="text-xs text-muted-foreground">现价</span>
          <span className="font-mono text-lg font-bold">{formatPrice(lastPrice)}</span>
          {asOf && <span className="text-xs text-muted-foreground">截至 {asOf}</span>}
          {source && <span className="text-xs text-muted-foreground">{source}</span>}
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {typeof target === 'number' && <span>距目标 {pctDiff(lastPrice, target)}</span>}
          {typeof stop === 'number' && <span>距止损 {pctDiff(lastPrice, stop)}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
