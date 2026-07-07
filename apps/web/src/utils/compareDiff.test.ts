import { describe, expect, it } from 'vitest'
import { buildMetricsDiff, insightsDiff, textChanged } from './compareDiff'

describe('compareDiff', () => {
  it('textChanged ignores surrounding whitespace', () => {
    expect(textChanged(' hello ', 'hello')).toBe(false)
    expect(textChanged('a', 'b')).toBe(true)
  })

  it('insightsDiff flags thesis and counter changes', () => {
    const diff = insightsDiff(
      { thesis: '增长逻辑清晰', counter_thesis: '估值偏高' },
      { thesis: '景气回落', counter_thesis: '估值偏高' },
    )
    expect(diff.thesis).toBe(true)
    expect(diff.counterThesis).toBe(false)
  })

  it('buildMetricsDiff marks changed values', () => {
    const rows = buildMetricsDiff(
      { fundamentals: [{ key: 'pe', label: '市盈率', value: '20', available: true }] },
      { fundamentals: [{ key: 'pe', label: '市盈率', value: '25', available: true }] },
    )
    const pe = rows.find((r) => r.key === 'pe')
    expect(pe?.changed).toBe(true)
    expect(pe?.leftValue).toBe('20')
    expect(pe?.rightValue).toBe('25')
  })
})
