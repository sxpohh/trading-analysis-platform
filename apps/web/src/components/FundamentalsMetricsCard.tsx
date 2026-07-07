import type { FundamentalsMetric } from '@/types/api'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type FundamentalsMetricsCardProps = {
  metrics: FundamentalsMetric[]
}

export function FundamentalsMetricsCard({ metrics }: FundamentalsMetricsCardProps) {
  if (metrics.length === 0) return null

  return (
    <section className="space-y-3" aria-label="核心指标">
      <h3 className="text-sm font-medium">核心指标</h3>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <Card
            key={m.key}
            size="sm"
            className={cn(!m.available && 'opacity-60')}
          >
            <CardContent className="space-y-0.5 py-3">
              <p className="text-xs text-muted-foreground">{m.label}</p>
              <p className="font-medium">
                {m.available && m.value ? m.value : '暂无'}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}
