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
import type { DashboardResponse } from '@/types/api'

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [apiOffline, setApiOffline] = useState(false)

  const reload = () =>
    fetchDashboard()
      .then((res) => {
        setData(res)
        setApiOffline(false)
      })
      .catch(() => {
        setApiOffline(true)
      })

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
        {apiOffline && (
          <p className="mx-4 text-xs text-muted-foreground lg:mx-6">
            API 离线，指标显示为 0；图表与表格为演示数据。请启动 apps/api 后端后自动同步。
          </p>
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
