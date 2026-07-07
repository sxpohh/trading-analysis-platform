import { describe, expect, it } from 'vitest'
import { derivePhaseStates } from './phases'
import { isValidTickerInput, suggestTickerSuffix } from './ticker'

describe('ticker utils', () => {
  it('suggests SZ suffix for 000021', () => {
    expect(suggestTickerSuffix('000021')).toBe('000021.SZ')
  })

  it('suggests SS suffix for 600519', () => {
    expect(suggestTickerSuffix('600519')).toBe('600519.SS')
  })

  it('validates ticker input', () => {
    expect(isValidTickerInput('000021')).toBe(true)
    expect(isValidTickerInput('AAPL')).toBe(true)
    expect(isValidTickerInput('')).toBe(false)
  })
})

describe('phase utils', () => {
  it('marks completed phases from events', () => {
    const states = derivePhaseStates([
      { type: 'phase', phase_id: 'market', status: 'completed' },
      { type: 'phase', phase_id: 'news', status: 'running' },
    ])
    expect(states.market).toBe('completed')
    expect(states.news).toBe('running')
    expect(states.decision).toBe('pending')
  })
})
