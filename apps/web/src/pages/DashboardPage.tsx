import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDashboard } from '@/api/client'
import { ChartAreaInteractive } from '@/components/chart-area-interactive'
import { DashboardJobsTable } from '@/components/dashboard-jobs-table'
import { SectionCards } from '@/components/section-cards'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import {
  buildDashboardJobRows,
  buildJobActivitySeries,
  computeDashboardMetrics,
} from '@/lib/dashboard-metrics'
import { humanizeError } from '@/utils/errors'
import { signalVariant } from '@/lib/signals'
import type { DashboardResponse } from '@/types/api'

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = () =>
    fetchDashboard()
      .then(setData)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useIntervalWhenVisible(reload, 8000)

  const metrics = useMemo(() => (data ? computeDashboardMetrics(data) : null), [data])
  const activitySeries = useMemo(
    () => (data ? buildJobActivitySeries(data.recent_jobs) : []),
    [data],
  )
  const jobRows = useMemo(() => (data ? buildDashboardJobRows(data) : []), [data])

  return (
    <div className="@container/main flex flex-1 flex-col gap-4 md:gap-6">
      <header className="space-y-1 px-4 lg:px-6">
        <p className="spotify-label text-muted-foreground">Morning Brief</p>
        <h1 className="text-2xl font-bold">投研工作台</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          进行中任务、最近结论与自选一览 — 三分钟内判断该不该动
        </p>
      </header>

      {error && (
        <div
          className="mx-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive shadow-[0_8px_8px_rgba(0,0,0,0.3)] lg:mx-6"
          role="alert"
        >
          {error}
        </div>
      )}

      {metrics && <SectionCards metrics={metrics} />}

      <div className="px-4 lg:px-6">
        <ChartAreaInteractive data={activitySeries} />
      </div>

      <div className="px-4 lg:px-6">
        <DashboardJobsTable rows={jobRows} />
      </div>

      {data && data.watchlist.length > 0 && (
        <section className="space-y-3 px-4 lg:px-6">
          <h2 className="text-sm font-bold">自选快照</h2>
          <ul className="flex flex-col gap-1">
            {data.watchlist.map((item) => (
              <li
                key={item.id}
                className="spotify-list-item flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold">{item.ticker}</span>
                  {item.note && <span className="text-sm text-muted-foreground">{item.note}</span>}
                  {item.last_signal ? (
                    <Badge variant={signalVariant(item.last_signal)}>{item.last_signal}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">未分析</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {item.last_job_id && (
                    <Button variant="link" size="sm" render={<Link to={`/report/${item.last_job_id}`} />}>
                      上次报告
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    render={
                      <Link to={`/analyze?ticker=${encodeURIComponent(item.ticker)}`} />
                    }
                  >
                    再分析
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
