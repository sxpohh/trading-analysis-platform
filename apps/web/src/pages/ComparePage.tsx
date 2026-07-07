import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchJob, fetchReport } from '../api/client'
import { CompareMetricsSection } from '../components/CompareMetricsSection'
import { CompareThesisSection } from '../components/CompareThesisSection'
import { DecisionCard } from '../components/DecisionCard'
import { buildMetricsDiff, insightsDiff } from '../utils/compareDiff'
import type { JobSummary, ReportData, TradeDecision } from '../types/api'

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
      <section className="panel">
        <p className="empty">请从历史页选择两条已完成记录进行对比。</p>
        <Link to="/history" className="table-link">
          前往历史
        </Link>
      </section>
    )
  }

  if (loading) return <p className="empty">加载对比…</p>
  if (error) return <p className="empty">{error}</p>
  if (!left || !right) return <p className="empty">数据不完整</p>

  return (
    <section className="panel compare-panel">
      <header className="panel-header">
        <div>
          <h2>
            {left.job.ticker} · 历史对比
          </h2>
          <p className="subtitle-sm">
            {left.job.trade_date} vs {right.job.trade_date}
          </p>
        </div>
        <Link to="/history" className="btn-ghost">
          返回历史
        </Link>
      </header>

      <CompareThesisSection
        leftDate={left.job.trade_date}
        rightDate={right.job.trade_date}
        left={left.data?.insights}
        right={right.data?.insights}
        diff={thesisDiff}
      />

      <CompareMetricsSection rows={metricsRows} />

      <div className="compare-grid">
        <article className="compare-col">
          <header className="compare-col-header">
            <h3>{left.job.trade_date}</h3>
            <Link to={`/report/${left.job.id}`} className="table-link">
              完整报告
            </Link>
          </header>
          {left.data?.decision ? (
            <DecisionCard decision={left.data.decision} highlightDiff={diff.left} compact />
          ) : (
            <p className="empty">无结构化决策</p>
          )}
        </article>

        <article className="compare-col">
          <header className="compare-col-header">
            <h3>{right.job.trade_date}</h3>
            <Link to={`/report/${right.job.id}`} className="table-link">
              完整报告
            </Link>
          </header>
          {right.data?.decision ? (
            <DecisionCard decision={right.data.decision} highlightDiff={diff.right} compact />
          ) : (
            <p className="empty">无结构化决策</p>
          )}
        </article>
      </div>

      <p className="report-disclaimer">
        高亮字段表示两次分析之间存在差异。仅供研究对比，不构成投资建议。
      </p>
    </section>
  )
}
