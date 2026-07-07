import type { ReportHighlights, ReportInsights } from '../types/api'

export function textChanged(left?: string | null, right?: string | null): boolean {
  return (left ?? '').trim() !== (right ?? '').trim()
}

export function insightsDiff(
  left?: ReportInsights | null,
  right?: ReportInsights | null,
): { thesis: boolean; counterThesis: boolean } {
  return {
    thesis: textChanged(left?.thesis, right?.thesis),
    counterThesis: textChanged(left?.counter_thesis, right?.counter_thesis),
  }
}

export type MetricDiffRow = {
  key: string
  label: string
  leftValue: string
  rightValue: string
  changed: boolean
  leftAvailable: boolean
  rightAvailable: boolean
}

const METRIC_ORDER = ['pe', 'pb', 'revenue_growth', 'roe', 'market_cap']

export function buildMetricsDiff(
  left?: ReportHighlights | null,
  right?: ReportHighlights | null,
): MetricDiffRow[] {
  const leftMap = new Map((left?.fundamentals ?? []).map((m) => [m.key, m]))
  const rightMap = new Map((right?.fundamentals ?? []).map((m) => [m.key, m]))
  const keys = new Set([...METRIC_ORDER, ...leftMap.keys(), ...rightMap.keys()])
  const ordered = [...METRIC_ORDER.filter((k) => keys.has(k)), ...[...keys].filter((k) => !METRIC_ORDER.includes(k))]

  return ordered.map((key) => {
    const lm = leftMap.get(key)
    const rm = rightMap.get(key)
    const leftValue = lm?.available && lm.value ? lm.value : '暂无'
    const rightValue = rm?.available && rm.value ? rm.value : '暂无'
    return {
      key,
      label: lm?.label ?? rm?.label ?? key,
      leftValue,
      rightValue,
      changed: leftValue !== rightValue,
      leftAvailable: lm?.available ?? false,
      rightAvailable: rm?.available ?? false,
    }
  })
}
