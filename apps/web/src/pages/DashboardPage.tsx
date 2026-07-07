import { useMemo, useState } from 'react'
import { fetchDashboard } from '@/api/client'
import { ChartAreaInteractive } from '@/components/chart-area-interactive'
import { DataTable } from '@/components/data-table'
import { SectionCards } from '@/components/section-cards'
import { DEMO_ACTIVITY_SERIES } from '@/data/dashboard-chart-demo'
import tableData from '@/data/dashboard-table.json'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import {
  buildJobActivitySeries,
  computeDashboardMetrics,
  EMPTY_DASHBOARD,
} from '@/lib/dashboard-metrics'
import { humanizeError } from '@/utils/errors'
import type { DashboardResponse } from '@/types/api'

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = () =>
    fetchDashboard()
      .then(setData)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useIntervalWhenVisible(reload, 8000)

  const metrics = useMemo(
    () => computeDashboardMetrics(data ?? EMPTY_DASHBOARD),
    [data],
  )
  const activitySeries = useMemo(() => {
    const real = data ? buildJobActivitySeries(data.recent_jobs) : []
    return real.length > 0 ? real : DEMO_ACTIVITY_SERIES
  }, [data])

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        {error && (
          <div
            className="mx-4 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive shadow-[0_8px_8px_rgba(0,0,0,0.3)] lg:mx-6"
            role="alert"
          >
            {error}
          </div>
        )}

        <SectionCards metrics={metrics} />

        <div className="px-4 lg:px-6">
          <ChartAreaInteractive data={activitySeries} />
        </div>

        <DataTable data={tableData} />
      </div>
    </div>
  )
}
