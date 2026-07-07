import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { daysAgoLocal, todayLocal } from './date'

describe('date utils', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('todayLocal uses local calendar date, not UTC', () => {
    vi.setSystemTime(new Date('2026-07-07T20:00:00+08:00'))
    expect(todayLocal()).toBe('2026-07-07')
  })

  it('todayLocal does not roll back to previous day near midnight UTC+8', () => {
    vi.setSystemTime(new Date('2026-07-08T01:30:00+08:00'))
    expect(todayLocal()).toBe('2026-07-08')
    expect(new Date().toISOString().slice(0, 10)).toBe('2026-07-07')
  })

  it('daysAgoLocal subtracts days in local timezone', () => {
    vi.setSystemTime(new Date('2026-07-07T12:00:00+08:00'))
    expect(daysAgoLocal(28)).toBe('2026-06-09')
  })
})
