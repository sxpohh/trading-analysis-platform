import type { DashboardRecentJob, DashboardResponse } from '@/types/api'

export const EMPTY_DASHBOARD: DashboardResponse = {
  active_jobs: [],
  recent_jobs: [],
  watchlist: [],
  queue: { total_active: 0, queued: 0, running: 0 },
}

export type DashboardMetrics = {
  activeCount: number
  recentCount: number
  watchlistCount: number
  completionRate: number
  adoptCount: number
  queuedCount: number
  runningCount: number
}

export function computeDashboardMetrics(data: DashboardResponse): DashboardMetrics {
  const recentCount = data.recent_jobs.length
  const completedCount = data.recent_jobs.filter((j) => j.status === 'completed').length
  const adoptCount = data.recent_jobs.filter((j) => j.verdict === 'adopt').length

  return {
    activeCount: data.queue.total_active,
    recentCount,
    watchlistCount: data.watchlist.length,
    completionRate: recentCount > 0 ? Math.round((completedCount / recentCount) * 100) : 0,
    adoptCount,
    queuedCount: data.queue.queued,
    runningCount: data.queue.running,
  }
}

export type JobActivityPoint = {
  date: string
  completed: number
  adopted: number
}

function toDateKey(iso: string): string {
  return iso.slice(0, 10)
}

export function buildJobActivitySeries(jobs: DashboardRecentJob[]): JobActivityPoint[] {
  const byDate = new Map<string, JobActivityPoint>()

  for (const job of jobs) {
    const raw = job.completed_at ?? job.created_at
    if (!raw) continue
    const date = toDateKey(raw)
    const point = byDate.get(date) ?? { date, completed: 0, adopted: 0 }
    if (job.status === 'completed') point.completed += 1
    if (job.verdict === 'adopt') point.adopted += 1
    byDate.set(date, point)
  }

  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}

export type DashboardJobRow = {
  id: string
  ticker: string
  tradeDate: string
  status: string
  signal: string | null
  verdict: string | null
  kind: 'active' | 'recent'
}

export function buildDashboardJobRows(data: DashboardResponse): DashboardJobRow[] {
  const active: DashboardJobRow[] = data.active_jobs.map((j) => ({
    id: j.id,
    ticker: j.ticker,
    tradeDate: j.trade_date,
    status: j.status,
    signal: null,
    verdict: null,
    kind: 'active',
  }))
  const recent: DashboardJobRow[] = data.recent_jobs.map((j) => ({
    id: j.id,
    ticker: j.ticker,
    tradeDate: j.trade_date,
    status: j.status,
    signal: j.signal ?? null,
    verdict: j.verdict ?? null,
    kind: 'recent',
  }))
  return [...active, ...recent]
}
