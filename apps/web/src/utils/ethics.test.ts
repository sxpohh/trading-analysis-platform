import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasAcknowledgedEthics, needsEthicsDisclaimer } from './ethics'

describe('ethics', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('needsEthicsDisclaimer only for live mode when unset', () => {
    vi.stubGlobal('window', {
      localStorage: {
        getItem: () => null,
        setItem: vi.fn(),
      },
    })
    expect(needsEthicsDisclaimer('live')).toBe(true)
    expect(needsEthicsDisclaimer('mock')).toBe(false)
  })

  it('needsEthicsDisclaimer false after acknowledge', () => {
    const store: Record<string, string> = { 'trading-agents-ethics-v1': '1' }
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store[key] ?? null,
        setItem: (key: string, value: string) => {
          store[key] = value
        },
      },
    })
    expect(hasAcknowledgedEthics()).toBe(true)
    expect(needsEthicsDisclaimer('live')).toBe(false)
  })
})
