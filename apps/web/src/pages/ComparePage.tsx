import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchJob, fetchReport } from '@/api/client'
import { CompareMetricsSection } from '@/components/CompareMetricsSection'
import { CompareThesisSection } from '@/components/CompareThesisSection'
import { DecisionCard } from '@/components/DecisionCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { buildMetricsDiff, insightsDiff } from '@/utils/compareDiff'
import type { JobSummary, ReportData, TradeDecision } from '@/types/api'

type CompareSide = {
  job: JobSummary
  data: ReportData | null
  report: string | null
}

function decisionDiff(
  left: TradeDecision | null | undefined,
  right: TradeDecision | null | undefined,
): { left: Partial<Record<keyof TradeDecision, boolean>>; right: Partial<Record<keyof TradeDecision, boolean>> } {
  const keys: (keyof TradeDecision)[] = [
    'signal',
    'confidence',
    'size_fraction',
    'target_price',
    'stop_loss',
    'rationale',
  ]
  const leftDiff: Partial<Record<keyof TradeDecision, boolean>> = {}
  const rightDiff: Partial<Record<keyof TradeDecision, boolean>> = {}
  for (const key of keys) {
    const lv = left?.[key]
    const rv = right?.[key]
    if (lv !== rv) {
      leftDiff[key] = true
      rightDiff[key] = true
    }
  }
  return { left: leftDiff, right: rightDiff }
}

export function ComparePage() {
  const [params] = useSearchParams()
  const leftId = params.get('a')
  const rightId = params.get('b')
  const [left, setLeft] = useState<CompareSide | null>(null)
  const [right, setRight] = useState<CompareSide | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!leftId || !rightId) {
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    Promise.all([
      fetchJob(leftId).then(async (job) => {
        const report = await fetchReport(leftId)
        return { job, data: report.data ?? null, report: report.report }
      }),
      fetchJob(rightId).then(async (job) => {
        const report = await fetchReport(rightId)
        return { job, data: report.data ?? null, report: report.report }
      }),
    ])
      .then(([l, r]) => {
        setLeft(l)
        setRight(r)
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载对比失败'))
      .finally(() => setLoading(false))
  }, [leftId, rightId])

  const diff = useMemo(
    () => decisionDiff(left?.data?.decision, right?.data?.decision),
    [left, right],
  )

  const thesisDiff = useMemo(
    () => insightsDiff(left?.data?.insights, right?.data?.insights),
    [left, right],
  )

  const metricsRows = useMemo(
    () => buildMetricsDiff(left?.data?.highlights, right?.data?.highlights),
    [left, right],
  )

  if (!leftId || !rightId) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-8">
          <p className="text-sm text-muted-foreground">请从历史页选择两条已完成记录进行对比。</p>
          <Button variant="outline" render={<Link to="/history" />}>
            前往历史
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">加载对比…</p>
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>
  }

  if (!left || !right) {
    return <p className="text-sm text-muted-foreground">数据不完整</p>
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>{left.job.ticker} · 历史对比</CardTitle>
            <CardDescription>
              {left.job.trade_date} vs {right.job.trade_date}
            </CardDescription>
          </div>
          <Button variant="outline" render={<Link to="/history" />}>
            返回历史
          </Button>
        </CardHeader>
      </Card>

      <CompareThesisSection
        leftDate={left.job.trade_date}
        rightDate={right.job.trade_date}
        left={left.data?.insights}
        right={right.data?.insights}
        diff={thesisDiff}
      />

      <CompareMetricsSection rows={metricsRows} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base">{left.job.trade_date}</CardTitle>
            <Button variant="link" size="sm" render={<Link to={`/report/${left.job.id}`} />}>
              完整报告
            </Button>
          </CardHeader>
          <CardContent>
            {left.data?.decision ? (
              <DecisionCard decision={left.data.decision} highlightDiff={diff.left} compact />
            ) : (
              <p className="text-sm text-muted-foreground">无结构化决策</p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <CardTitle className="text-base">{right.job.trade_date}</CardTitle>
            <Button variant="link" size="sm" render={<Link to={`/report/${right.job.id}`} />}>
              完整报告
            </Button>
          </CardHeader>
          <CardContent>
            {right.data?.decision ? (
              <DecisionCard decision={right.data.decision} highlightDiff={diff.right} compact />
            ) : (
              <p className="text-sm text-muted-foreground">无结构化决策</p>
            )}
          </CardContent>
        </Card>
      </div>

      <p className="text-xs text-muted-foreground">
        高亮字段表示两次分析之间存在差异。仅供研究对比，不构成投资建议。
      </p>
    </div>
  )
}
