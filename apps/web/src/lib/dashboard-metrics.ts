import type {
  DashboardRecentJob,
  DashboardResponse,
  QueueJob,
  WatchlistItem,
} from '@/types/api'
import { jobHref } from '@/lib/job-routes'

export const EMPTY_DASHBOARD: DashboardResponse = {
  active_jobs: [],
  recent_jobs: [],
  watchlist: [],
  queue: { total_active: 0, queued: 0, running: 0 },
}

export type DashboardTab = 'active' | 'recent' | 'watchlist' | 'ignored'

export type DashboardCardFilter = 'active' | 'recent' | 'watchlist' | 'completion'

export type DashboardMetrics = {
  activeCount: number
  recentCount: number
  watchlistCount: number
  completionRate: number
  adoptCount: number
  queuedCount: number
  runningCount: number
  staleWatchlistCount: number
  buySignalWeekCount: number
}

export type JobActivityPoint = {
  date: string
  completed: number
  adopted: number
}

export type ResearchTableRow = {
  id: string
  ticker: string
  label: string
  preset: string
  status: string
  statusKey: string
  signal: string | null
  verdict: string | null
  tradeDate: string
  sortDate: string
  jobId: string | null
  href: string
  canVerdict: boolean
  tab: DashboardTab
  isStale?: boolean
}

const PRESET_LABELS: Record<string, string> = {
  quick: '快速',
  standard: '标准',
  deep: '深度',
  live: '标准',
  mock: '模拟',
}

const STATUS_LABELS: Record<string, string> = {
  queued: '排队中',
  running: '运行中',
  completed: '已完成',
  failed: '失败',
  pending: '待分析',
  tracked: '已跟踪',
}

const VERDICT_LABELS: Record<string, string> = {
  adopt: '采纳',
  doubt: '存疑',
  ignore: '忽略',
}

export function presetLabel(value: string | null | undefined): string {
  if (!value) return '标准'
  return PRESET_LABELS[value.toLowerCase()] ?? value
}

export function statusLabel(key: string): string {
  return STATUS_LABELS[key] ?? key
}

export function verdictLabel(value: string | null | undefined): string {
  if (!value) return '未裁决'
  return VERDICT_LABELS[value] ?? value
}

const STALE_DAYS = 7

export function isStaleWatchlist(item: WatchlistItem, now = Date.now()): boolean {
  if (!item.last_analyzed_at) return true
  const ms = now - new Date(item.last_analyzed_at).getTime()
  return ms > STALE_DAYS * 86_400_000
}

function isWithinDays(iso: string | null | undefined, days: number, now = Date.now()): boolean {
  if (!iso) return false
  const ms = now - new Date(iso).getTime()
  return ms >= 0 && ms <= days * 86_400_000
}

export function computeDashboardMetrics(data: DashboardResponse): DashboardMetrics {
  const recentCount = data.recent_jobs.length
  const completedCount = data.recent_jobs.filter((j) => j.status === 'completed').length
  const adoptCount = data.recent_jobs.filter((j) => j.verdict === 'adopt').length
  const staleWatchlistCount = data.watchlist.filter((w) => isStaleWatchlist(w)).length
  const buySignalWeekCount = data.recent_jobs.filter(
    (j) => (j.signal ?? '').toLowerCase() === 'buy' && isWithinDays(j.completed_at ?? j.created_at, 7),
  ).length

  return {
    activeCount: data.queue.total_active,
    recentCount,
    watchlistCount: data.watchlist.length,
    completionRate: recentCount > 0 ? Math.round((completedCount / recentCount) * 100) : 0,
    adoptCount,
    queuedCount: data.queue.queued,
    runningCount: data.queue.running,
    staleWatchlistCount,
    buySignalWeekCount,
  }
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

function activeRow(job: QueueJob): ResearchTableRow {
  return {
    id: job.id,
    ticker: job.ticker,
    label: `${job.ticker} · ${job.trade_date}`,
    preset: presetLabel(job.mode),
    status: statusLabel(job.status),
    statusKey: job.status,
    signal: null,
    verdict: null,
    tradeDate: job.trade_date,
    sortDate: toDateKey(job.created_at),
    jobId: job.id,
    href: `/run/${job.id}`,
    canVerdict: false,
    tab: 'active',
  }
}

function recentRow(job: DashboardRecentJob): ResearchTableRow {
  const tab: DashboardTab = job.verdict === 'ignore' ? 'ignored' : 'recent'
  return {
    id: job.id,
    ticker: job.ticker,
    label: `${job.ticker} · ${job.trade_date}`,
    preset: presetLabel(job.mode),
    status: statusLabel(job.status),
    statusKey: job.status,
    signal: job.signal ?? null,
    verdict: job.verdict ?? null,
    tradeDate: job.trade_date,
    sortDate: toDateKey(job.completed_at ?? job.created_at),
    jobId: job.id,
    href: jobHref(job),
    canVerdict: job.status === 'completed',
    tab,
  }
}

function watchlistRow(item: WatchlistItem): ResearchTableRow {
  const stale = isStaleWatchlist(item)
  const lastStatus = item.last_job_status ?? (item.last_job_id ? 'completed' : '')
  const failedLast = lastStatus === 'failed'
  return {
    id: `wl-${item.id}`,
    ticker: item.ticker,
    label: item.note ? `${item.ticker} · ${item.note}` : item.ticker,
    preset: '—',
    status: failedLast ? statusLabel('failed') : stale ? '待更新' : statusLabel('tracked'),
    statusKey: failedLast ? 'failed' : stale ? 'pending' : 'tracked',
    signal: item.last_signal ?? null,
    verdict: null,
    tradeDate: '—',
    sortDate: toDateKey(item.last_analyzed_at ?? item.created_at),
    jobId: item.last_job_id ?? null,
    href: item.last_job_id
      ? jobHref({ id: item.last_job_id, status: lastStatus || 'completed' })
      : `/analyze?ticker=${encodeURIComponent(item.ticker)}`,
    canVerdict: false,
    tab: 'watchlist',
    isStale: stale && !failedLast,
  }
}

export function buildResearchTableRows(data: DashboardResponse): ResearchTableRow[] {
  const active = data.active_jobs.map(activeRow)
  const recent = data.recent_jobs.map(recentRow)
  const watchlist = data.watchlist.map(watchlistRow)
  return [...active, ...recent, ...watchlist]
}

export function filterResearchRows(
  rows: ResearchTableRow[],
  tab: DashboardTab,
  dateFilter: string | null,
): ResearchTableRow[] {
  let list = rows.filter((r) => r.tab === tab)
  if (tab === 'watchlist') {
    list = [...list].sort((a, b) => Number(b.isStale) - Number(a.isStale))
  }
  if (dateFilter) {
    list = list.filter((r) => r.sortDate === dateFilter)
  }
  return list
}

export function tabCounts(rows: ResearchTableRow[]): Record<DashboardTab, number> {
  return {
    active: rows.filter((r) => r.tab === 'active').length,
    recent: rows.filter((r) => r.tab === 'recent').length,
    watchlist: rows.filter((r) => r.tab === 'watchlist').length,
    ignored: rows.filter((r) => r.tab === 'ignored').length,
  }
}

export function cardFilterToTab(card: DashboardCardFilter): DashboardTab {
  if (card === 'active') return 'active'
  if (card === 'watchlist') return 'watchlist'
  return 'recent'
}

/** @deprecated 使用 buildResearchTableRows */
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
