import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchTickerTimeline } from '@/api/client'
import type { TickerTimelineItem } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { signalVariant } from '@/lib/signals'
import { cn } from '@/lib/utils'

type DecisionTrajectoryProps = {
  ticker: string
  currentJobId?: string
}

function verdictLabel(v: string | null | undefined): string {
  if (v === 'adopt') return '已采纳'
  if (v === 'doubt') return '存疑'
  if (v === 'ignore') return '已忽略'
  return ''
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return iso.slice(0, 10)
  } catch {
    return iso
  }
}

export function DecisionTrajectory({ ticker, currentJobId }: DecisionTrajectoryProps) {
  const [items, setItems] = useState<TickerTimelineItem[]>([])
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!ticker) return
    fetchTickerTimeline(ticker)
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
  }, [ticker])

  if (error) return <p className="text-sm text-destructive">{error}</p>
  if (items.length <= 1) return null

  return (
    <Card size="sm" className="border-border/60" aria-label="历史决策轨迹">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">历史轨迹 · {ticker}</CardTitle>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={cn(
                'rounded-lg border px-3 py-2 text-sm',
                item.id === currentJobId && 'border-primary bg-primary/5',
              )}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs">{formatDate(item.trade_date)}</span>
                {item.signal && <Badge variant={signalVariant(item.signal)}>{item.signal}</Badge>}
                {item.preset && item.preset !== 'standard' && (
                  <Badge variant="outline">{item.preset}</Badge>
                )}
                {verdictLabel(item.verdict) && (
                  <span className="text-xs text-muted-foreground">{verdictLabel(item.verdict)}</span>
                )}
              </div>
              {item.verdict_note && (
                <p className="mt-1 text-xs text-muted-foreground">{item.verdict_note}</p>
              )}
              {item.id !== currentJobId && (
                <Button variant="link" size="sm" className="mt-1 h-auto p-0" render={<Link to={`/report/${item.id}`} />}>
                  查看报告
                </Button>
              )}
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
