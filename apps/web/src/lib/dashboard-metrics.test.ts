import { describe, expect, it } from 'vitest'

import {
  buildDashboardJobRows,
  buildJobActivitySeries,
  buildResearchTableRows,
  cardFilterToTab,
  computeDashboardMetrics,
  filterResearchRows,
  isStaleWatchlist,
  tabCounts,
} from './dashboard-metrics'
import type { DashboardResponse } from '@/types/api'

const sample: DashboardResponse = {
  active_jobs: [
    {
      id: 'a1',
      ticker: 'AAPL',
      trade_date: '2026-07-01',
      status: 'running',
      mode: 'standard',
      created_at: '2026-07-01T10:00:00Z',
    },
  ],
  recent_jobs: [
    {
      id: 'r1',
      ticker: 'MSFT',
      trade_date: '2026-06-28',
      status: 'completed',
      mode: 'standard',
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
      mode: 'quick',
      created_at: '2026-06-27T08:00:00Z',
      completed_at: '2026-06-27T09:00:00Z',
      signal: null,
      verdict: 'ignore',
    },
  ],
  watchlist: [
    {
      id: 1,
      ticker: 'AAPL',
      created_at: '2026-06-01T00:00:00Z',
      last_analyzed_at: null,
    },
  ],
  queue: { queued: 2, running: 1, total_active: 3 },
}

describe('dashboard-metrics', () => {
  it('computes metrics from dashboard response', () => {
    const m = computeDashboardMetrics(sample)
    expect(m).toMatchObject({
      activeCount: 3,
      recentCount: 2,
      watchlistCount: 1,
      completionRate: 50,
      adoptCount: 1,
      queuedCount: 2,
      runningCount: 1,
      staleWatchlistCount: 1,
      buySignalWeekCount: 0,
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

  it('builds research table rows with tabs', () => {
    const rows = buildResearchTableRows(sample)
    expect(tabCounts(rows)).toEqual({
      active: 1,
      recent: 1,
      watchlist: 1,
      ignored: 1,
    })
  })

  it('filters rows by tab and date', () => {
    const rows = buildResearchTableRows(sample)
    const recent = filterResearchRows(rows, 'recent', null)
    expect(recent).toHaveLength(1)
    expect(recent[0].ticker).toBe('MSFT')
    const byDate = filterResearchRows(rows, 'recent', '2026-06-28')
    expect(byDate).toHaveLength(1)
  })

  it('detects stale watchlist', () => {
    expect(isStaleWatchlist({ id: 1, ticker: 'X', created_at: '2020-01-01T00:00:00Z' })).toBe(
      true,
    )
  })

  it('routes failed watchlist job to run page', () => {
    const data: DashboardResponse = {
      ...sample,
      watchlist: [
        {
          id: 2,
          ticker: 'FAIL.SZ',
          created_at: '2026-06-01T00:00:00Z',
          last_job_id: 'fail-1',
          last_job_status: 'failed',
        },
      ],
    }
    const row = buildResearchTableRows(data).find((r) => r.ticker === 'FAIL.SZ')
    expect(row?.href).toBe('/run/fail-1')
    expect(row?.statusKey).toBe('failed')
  })

  it('maps card filter to tab', () => {
    expect(cardFilterToTab('active')).toBe('active')
    expect(cardFilterToTab('completion')).toBe('recent')
  })
})
