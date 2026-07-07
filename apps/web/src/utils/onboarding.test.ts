import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasSeenOnboarding, markOnboardingSeen } from './onboarding'

describe('onboarding', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('hasSeenOnboarding returns false when unset', () => {
    const store: Record<string, string> = {}
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (key: string) => store[key] ?? null,
        setItem: (key: string, value: string) => {
          store[key] = value
        },
      },
    })
    expect(hasSeenOnboarding()).toBe(false)
    markOnboardingSeen()
    expect(hasSeenOnboarding()).toBe(true)
  })
})
