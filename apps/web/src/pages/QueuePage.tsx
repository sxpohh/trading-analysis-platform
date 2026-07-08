import { useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchQueue } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import type { QueueJob, QueueStats } from '@/types/api'

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '准备中',
    queued: '排队中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

export function QueuePage() {
  const [jobs, setJobs] = useState<QueueJob[]>([])
  const [stats, setStats] = useState<QueueStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = () =>
    fetchQueue()
      .then((res) => {
        setJobs(res.jobs)
        setStats(res.stats)
      })
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))

  useIntervalWhenVisible(reload, 4000)

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>任务队列</CardTitle>
          <CardDescription>
            {stats
              ? `运行中 ${stats.running} · 排队 ${stats.queued}`
              : '批量分析按顺序执行'}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={() => reload()}>
          刷新
        </Button>
      </CardHeader>

      <CardContent className="space-y-3">
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {jobs.length === 0 && !error && (
          <p className="text-sm text-muted-foreground">
            当前没有进行中的任务。可在自选股页发起批量分析。
          </p>
        )}

        {jobs.length > 0 && (
          <ul className="flex flex-col gap-1">
            {jobs.map((job) => (
              <li
                key={job.id}
                className="spotify-list-item flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-bold">{job.ticker}</span>
                  <span className="text-sm text-muted-foreground">· {job.trade_date}</span>
                  {job.batch_id && <Badge variant="secondary">批次</Badge>}
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{statusLabel(job.status)}</Badge>
                  {(job.status === 'running' ||
                    job.status === 'pending' ||
                    job.status === 'queued' ||
                    job.status === 'failed' ||
                    job.status === 'completed') && (
                    <Button variant="link" size="sm" render={<Link to={job.status === 'completed' ? `/report/${job.id}` : `/run/${job.id}`} />}>
                      {job.status === 'completed' ? '查看报告' : job.status === 'failed' ? '查看原因' : '查看进度'}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
