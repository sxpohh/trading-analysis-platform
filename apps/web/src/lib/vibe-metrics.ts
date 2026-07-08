import type { VibeBacktestMetrics } from '@/types/vibe'

export type MetricDef = {
  key: string
  label: string
  type: 'pct' | 'num' | 'int'
  higherIsBetter: boolean
}

export const COMPARE_METRICS: MetricDef[] = [
  { key: 'total_return', label: '总收益', type: 'pct', higherIsBetter: true },
  { key: 'annualized_return', label: '年化收益', type: 'pct', higherIsBetter: true },
  { key: 'sharpe', label: 'Sharpe', type: 'num', higherIsBetter: true },
  { key: 'max_drawdown', label: '最大回撤', type: 'pct', higherIsBetter: false },
  { key: 'win_rate', label: '胜率', type: 'pct', higherIsBetter: true },
  { key: 'trade_count', label: '交易次数', type: 'int', higherIsBetter: true },
]

const ALIASES: Record<string, string> = {
  annual_return: 'annualized_return',
}

export function resolveMetric(metrics: VibeBacktestMetrics | undefined, key: string): number | undefined {
  if (!metrics) return undefined
  const raw = metrics[key]
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw
  for (const [alias, canonical] of Object.entries(ALIASES)) {
    if (canonical === key) {
      const v = metrics[alias]
      if (typeof v === 'number' && Number.isFinite(v)) return v
    }
  }
  return undefined
}

export function formatMetric(value: number | undefined, type: MetricDef['type']): string {
  if (value == null || !Number.isFinite(value)) return '—'
  if (type === 'pct') return `${(value * 100).toFixed(2)}%`
  if (type === 'int') return value.toFixed(0)
  return value.toFixed(3)
}

export function truncateText(text: string | undefined, max = 48): string {
  if (!text) return '—'
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}
