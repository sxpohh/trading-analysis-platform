import type { BacktestReport } from '@/types/api'
import { Card, CardContent } from '@/components/ui/card'

export function formatMetric(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  return value.toFixed(digits)
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function formatSignedPercent(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  const pct = value * 100
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(digits)}%`
}

type BacktestMetricsProps = {
  report: BacktestReport
}

const METRICS: { key: keyof BacktestReport; label: string; format: (v: number | null | undefined) => string }[] = [
  { key: 'sharpe', label: 'Sharpe', format: (v) => formatMetric(v, 3) },
  { key: 'hit_rate', label: '命中率', format: formatPercent },
  { key: 'total_return', label: '总收益', format: formatSignedPercent },
  { key: 'expectancy', label: '期望收益', format: formatSignedPercent },
  { key: 'worst_drawdown', label: '最大回撤', format: formatSignedPercent },
]

export function BacktestMetrics({ report }: BacktestMetricsProps) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {METRICS.map(({ key, label, format }) => (
        <Card key={key} size="sm">
          <CardContent className="space-y-0.5 py-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-mono text-lg font-semibold">{format(report[key] as number | null | undefined)}</p>
          </CardContent>
        </Card>
      ))}
      <Card size="sm">
        <CardContent className="space-y-0.5 py-4">
          <p className="text-xs text-muted-foreground">B/S/H</p>
          <p className="font-mono text-lg font-semibold">
            {report.n_buy ?? 0}/{report.n_sell ?? 0}/{report.n_hold ?? 0}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
