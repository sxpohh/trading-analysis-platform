import { describe, expect, it } from 'vitest'

import {
  buildDashboardJobRows,
  buildJobActivitySeries,
  computeDashboardMetrics,
} from './dashboard-metrics'
import type { DashboardResponse } from '@/types/api'

const sample: DashboardResponse = {
  active_jobs: [
    {
      id: 'a1',
      ticker: 'AAPL',
      trade_date: '2026-07-01',
      status: 'running',
      mode: 'live',
      created_at: '2026-07-01T10:00:00Z',
    },
  ],
  recent_jobs: [
    {
      id: 'r1',
      ticker: 'MSFT',
      trade_date: '2026-06-28',
      status: 'completed',
      mode: 'live',
      created_at: '2026-06-28T08:00:00Z',
      completed_at: '2026-06-28T09:00:00Z',
      signal: 'buy',
      verdict: 'adopt',
    },
    {
      id: 'r2',
      ticker: 'GOOG',
      trade_date: '2026-06-27',
      status: 'failed',
      mode: 'live',
      created_at: '2026-06-27T08:00:00Z',
      completed_at: '2026-06-27T09:00:00Z',
      signal: null,
      verdict: null,
    },
  ],
  watchlist: [{ id: 1, ticker: 'AAPL', created_at: '2026-06-01T00:00:00Z' }],
  queue: { queued: 2, running: 1, total_active: 3 },
}

describe('dashboard-metrics', () => {
  it('computes metrics from dashboard response', () => {
    expect(computeDashboardMetrics(sample)).toEqual({
      activeCount: 3,
      recentCount: 2,
      watchlistCount: 1,
      completionRate: 50,
      adoptCount: 1,
      queuedCount: 2,
      runningCount: 1,
    })
  })

  it('builds activity series by date', () => {
    expect(buildJobActivitySeries(sample.recent_jobs)).toEqual([
      { date: '2026-06-27', completed: 0, adopted: 0 },
      { date: '2026-06-28', completed: 1, adopted: 1 },
    ])
  })

  it('builds combined job rows', () => {
    const rows = buildDashboardJobRows(sample)
    expect(rows).toHaveLength(3)
    expect(rows[0].kind).toBe('active')
    expect(rows[1].kind).toBe('recent')
  })
})
