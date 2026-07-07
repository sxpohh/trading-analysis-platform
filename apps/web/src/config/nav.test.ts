import { describe, expect, it } from 'vitest'
import { isNavActive } from './nav'

describe('isNavActive', () => {
  it('matches home only on exact path', () => {
    expect(isNavActive('/', '/')).toBe(true)
    expect(isNavActive('/analyze', '/')).toBe(false)
  })

  it('matches nested routes for non-root items', () => {
    expect(isNavActive('/history/compare', '/history')).toBe(true)
    expect(isNavActive('/report/job-1', '/analyze')).toBe(false)
  })

  it('matches analyze exactly', () => {
    expect(isNavActive('/analyze', '/analyze')).toBe(true)
    expect(isNavActive('/', '/analyze')).toBe(false)
  })
})
