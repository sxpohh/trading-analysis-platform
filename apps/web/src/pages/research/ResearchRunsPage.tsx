import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { listVibeRuns } from '@/api/vibeClient'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { VibeRunListItem } from '@/types/vibe'
import { formatMetric, truncateText } from '@/lib/vibe-metrics'
import { humanizeError } from '@/utils/errors'

function statusTone(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const s = status.toLowerCase()
  if (s === 'success' || s === 'completed') return 'default'
  if (s === 'failed' || s === 'error') return 'destructive'
  return 'secondary'
}

export function ResearchRunsPage() {
  const [runs, setRuns] = useState<VibeRunListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    listVibeRuns(50)
      .then(setRuns)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Vibe 侧车产生的回测与 Agent 运行记录</p>
        <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
          刷新
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {loading && <p className="text-sm text-muted-foreground">加载中…</p>}

      {!loading && runs.length === 0 && (
        <p className="rounded-xl border border-dashed border-border/60 p-8 text-center text-sm text-muted-foreground">
          暂无运行记录。先在「对话」中发起回测或研究任务。
        </p>
      )}

      <ul className="space-y-2">
        {runs.map((run) => (
          <li key={run.run_id}>
            <Link
              to={`/research/runs/${encodeURIComponent(run.run_id)}`}
              className="flex flex-col gap-2 rounded-xl border border-border/60 bg-card/40 p-4 transition-colors hover:bg-secondary/30 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusTone(run.status)}>{run.status}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">{run.run_id}</span>
                </div>
                <p className="truncate text-sm font-medium">{truncateText(run.prompt, 80)}</p>
                <p className="text-xs text-muted-foreground">{run.created_at}</p>
              </div>
              <div className="flex shrink-0 gap-4 text-xs text-muted-foreground">
                <span>收益 {formatMetric(run.total_return, 'pct')}</span>
                <span>Sharpe {formatMetric(run.sharpe, 'num')}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
