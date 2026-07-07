import { describe, expect, it } from 'vitest'
import {
  buildDebateExportBubbles,
  clipDebateText,
  DEBATE_ACCENTS,
  hasDebateExportContent,
} from './debateExport'

describe('debateExport', () => {
  it('clipDebateText trims and truncates', () => {
    expect(clipDebateText('  hello  ')).toBe('hello')
    expect(clipDebateText('x'.repeat(300), 280)?.endsWith('…')).toBe(true)
    expect(clipDebateText('   ')).toBeNull()
  })

  it('hasDebateExportContent detects available sections', () => {
    expect(hasDebateExportContent({}, {})).toBe(false)
    expect(hasDebateExportContent({ bull: '看多' }, {})).toBe(true)
    expect(hasDebateExportContent({}, { history: '风控通过' })).toBe(true)
  })

  it('buildDebateExportBubbles maps roles and accents', () => {
    const { investment, risk } = buildDebateExportBubbles(
      { bull: 'B', bear: 'S', judge: 'J' },
      { history: 'R' },
    )
    expect(investment).toHaveLength(3)
    expect(investment[0]).toEqual({ role: '多方 Bull', text: 'B', accent: DEBATE_ACCENTS.bull })
    expect(risk).toEqual([{ role: '风控合议', text: 'R', accent: DEBATE_ACCENTS.risk }])
  })
})
