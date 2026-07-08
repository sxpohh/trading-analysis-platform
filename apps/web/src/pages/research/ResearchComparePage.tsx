import { useEffect, useMemo, useState } from 'react'
import { fetchVibeRun, listVibeRuns } from '@/api/vibeClient'
import { Button } from '@/components/ui/button'
import {
  COMPARE_METRICS,
  formatMetric,
  resolveMetric,
  truncateText,
  type MetricDef,
} from '@/lib/vibe-metrics'
import type { VibeBacktestMetrics, VibeRunListItem } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

function diffClass(a: number | undefined, b: number | undefined, def: MetricDef): string {
  if (a == null || b == null) return ''
  const better = def.higherIsBetter ? b > a : b < a
  const worse = def.higherIsBetter ? b < a : b > a
  if (better) return 'text-emerald-600 dark:text-emerald-400'
  if (worse) return 'text-destructive'
  return ''
}

export function ResearchComparePage() {
  const [runs, setRuns] = useState<VibeRunListItem[]>([])
  const [leftId, setLeftId] = useState('')
  const [rightId, setRightId] = useState('')
  const [leftMetrics, setLeftMetrics] = useState<VibeBacktestMetrics | undefined>()
  const [rightMetrics, setRightMetrics] = useState<VibeBacktestMetrics | undefined>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listVibeRuns(50)
      .then((items) => {
        setRuns(items)
        if (items[0]) setLeftId(items[0].run_id)
        if (items[1]) setRightId(items[1].run_id)
      })
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))
  }, [])

  const leftRun = useMemo(() => runs.find((r) => r.run_id === leftId), [runs, leftId])
  const rightRun = useMemo(() => runs.find((r) => r.run_id === rightId), [runs, rightId])

  const loadCompare = async () => {
    if (!leftId || !rightId || leftId === rightId) {
      setError('请选择两个不同的 Run')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const [left, right] = await Promise.all([fetchVibeRun(leftId), fetchVibeRun(rightId)])
      setLeftMetrics(left.metrics)
      setRightMetrics(right.metrics)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '对比失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">选择两次运行，并排对比核心回测指标</p>

      <div className="grid gap-3 rounded-xl border border-border/60 bg-card/40 p-4 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="font-medium">Run A</span>
          <select
            className="w-full rounded-md border border-border bg-background px-2 py-2 text-sm"
            value={leftId}
            onChange={(e) => setLeftId(e.target.value)}
          >
            {runs.map((r) => (
              <option key={r.run_id} value={r.run_id}>
                {truncateText(r.prompt, 40) || r.run_id}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="font-medium">Run B</span>
          <select
            className="w-full rounded-md border border-border bg-background px-2 py-2 text-sm"
            value={rightId}
            onChange={(e) => setRightId(e.target.value)}
          >
            {runs.map((r) => (
              <option key={r.run_id} value={r.run_id}>
                {truncateText(r.prompt, 40) || r.run_id}
              </option>
            ))}
          </select>
        </label>
      </div>

      <Button onClick={() => void loadCompare()} disabled={loading || runs.length < 2}>
        {loading ? '对比中…' : '开始对比'}
      </Button>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {leftMetrics && rightMetrics && (
        <div className="overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-secondary/30">
                <th className="p-3 text-left font-medium">指标</th>
                <th className="p-3 text-right font-medium">A</th>
                <th className="p-3 text-right font-medium">B</th>
                <th className="p-3 text-right font-medium">差值 (B−A)</th>
              </tr>
            </thead>
            <tbody>
              {COMPARE_METRICS.map((m) => {
                const a = resolveMetric(leftMetrics, m.key)
                const b = resolveMetric(rightMetrics, m.key)
                const delta =
                  a != null && b != null && Number.isFinite(a) && Number.isFinite(b) ? b - a : undefined
                return (
                  <tr key={m.key} className="border-b border-border/40">
                    <td className="p-3 text-muted-foreground">{m.label}</td>
                    <td className="p-3 text-right font-mono">{formatMetric(a, m.type)}</td>
                    <td className={`p-3 text-right font-mono ${diffClass(a, b, m)}`}>
                      {formatMetric(b, m.type)}
                    </td>
                    <td className="p-3 text-right font-mono text-muted-foreground">
                      {delta != null ? formatMetric(delta, m.type) : '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p className="border-t border-border/60 p-3 text-xs text-muted-foreground">
            A: {truncateText(leftRun?.prompt, 60) || leftId} · B:{' '}
            {truncateText(rightRun?.prompt, 60) || rightId}
          </p>
        </div>
      )}
    </div>
  )
}
