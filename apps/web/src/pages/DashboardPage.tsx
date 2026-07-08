import { useEffect, useMemo, useState } from 'react'
import { fetchDashboard } from '@/api/client'
import { ChartAreaInteractive } from '@/components/chart-area-interactive'
import { DashboardResearchTable } from '@/components/dashboard-research-table'
import { SectionCards } from '@/components/section-cards'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import {
  buildJobActivitySeries,
  buildResearchTableRows,
  cardFilterToTab,
  computeDashboardMetrics,
  EMPTY_DASHBOARD,
  type DashboardCardFilter,
  type DashboardTab,
} from '@/lib/dashboard-metrics'
import type { DashboardResponse } from '@/types/api'

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [apiOffline, setApiOffline] = useState(false)
  const [tab, setTab] = useState<DashboardTab>('recent')
  const [activeCard, setActiveCard] = useState<DashboardCardFilter | null>(null)
  const [dateFilter, setDateFilter] = useState<string | null>(null)

  const reload = () =>
    fetchDashboard()
      .then((res) => {
        setData(res)
        setApiOffline(false)
      })
      .catch(() => {
        setApiOffline(true)
      })

  useEffect(() => {
    void reload()
  }, [])

  useIntervalWhenVisible(reload, 8000)

  const metrics = useMemo(
    () => computeDashboardMetrics(data ?? EMPTY_DASHBOARD),
    [data],
  )
  const activitySeries = useMemo(
    () => (data ? buildJobActivitySeries(data.recent_jobs) : []),
    [data],
  )
  const tableRows = useMemo(
    () => buildResearchTableRows(data ?? EMPTY_DASHBOARD),
    [data],
  )

  const handleCardClick = (card: DashboardCardFilter) => {
    setActiveCard(card)
    setTab(cardFilterToTab(card))
    setDateFilter(null)
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        {apiOffline && (
          <p className="mx-4 text-xs text-muted-foreground lg:mx-6">
            API 离线，指标为 0，表格与图表暂无真实数据。请启动 apps/api 后端后自动同步。
          </p>
        )}

        <SectionCards
          metrics={metrics}
          activeCard={activeCard}
          onCardClick={handleCardClick}
        />

        <div className="px-4 lg:px-6">
          <ChartAreaInteractive
            data={activitySeries}
            selectedDate={dateFilter}
            onDateSelect={setDateFilter}
            loading={data === null && !apiOffline}
          />
        </div>

        <DashboardResearchTable
          rows={tableRows}
          tab={tab}
          onTabChange={(t) => {
            setTab(t)
            setActiveCard(null)
          }}
          dateFilter={dateFilter}
          onDateFilterClear={() => setDateFilter(null)}
          onVerdictSaved={reload}
        />
      </div>
    </div>
  )
}
