import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchVibeRun } from '@/api/vibeClient'
import { SafeMarkdown } from '@/components/SafeMarkdown'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { COMPARE_METRICS, formatMetric, resolveMetric, truncateText } from '@/lib/vibe-metrics'
import type { VibeRunDetail } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

export function ResearchRunDetailPage() {
  const { runId } = useParams<{ runId: string }>()
  const [run, setRun] = useState<VibeRunDetail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!runId) return
    fetchVibeRun(runId)
      .then(setRun)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))
      .finally(() => setLoading(false))
  }, [runId])

  const equityData =
    run?.equity_curve?.map((p) => ({
      time: p.time,
      value: p.value ?? p.equity ?? 0,
    })) ?? []

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" render={<Link to="/research/runs" />}>
          返回列表
        </Button>
        {run && <Badge variant="secondary">{run.status}</Badge>}
        {runId && <span className="font-mono text-xs text-muted-foreground">{runId}</span>}
      </div>

      {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {run && (
        <>
          <section className="rounded-xl border border-border/60 bg-card/40 p-4">
            <h2 className="mb-2 text-sm font-semibold">研究目标</h2>
            <p className="text-sm text-muted-foreground">{truncateText(run.prompt, 500)}</p>
          </section>

          {run.metrics && (
            <section className="rounded-xl border border-border/60 bg-card/40 p-4">
              <h2 className="mb-3 text-sm font-semibold">回测指标</h2>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {COMPARE_METRICS.map((m) => (
                  <div
                    key={m.key}
                    className="flex items-center justify-between rounded-lg border border-border/50 px-3 py-2 text-sm"
                  >
                    <span className="text-muted-foreground">{m.label}</span>
                    <span className="font-mono font-medium">
                      {formatMetric(resolveMetric(run.metrics, m.key), m.type)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}

          {equityData.length > 0 && (
            <section className="rounded-xl border border-border/60 bg-card/40 p-4">
              <h2 className="mb-3 text-sm font-semibold">权益曲线</h2>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={equityData}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                    <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 10 }} width={56} />
                    <Tooltip />
                    <Line type="monotone" dataKey="value" stroke="hsl(var(--primary))" dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          )}

          {(run.analysis || run.final_report) && (
            <section className="rounded-xl border border-border/60 bg-card/40 p-4">
              <h2 className="mb-3 text-sm font-semibold">分析报告</h2>
              <SafeMarkdown content={run.final_report || run.analysis || ''} />
            </section>
          )}
        </>
      )}
    </div>
  )
}
