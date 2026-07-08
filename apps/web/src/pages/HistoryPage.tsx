import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { fetchJobs } from '@/api/client'
import { analyzeRetryHref } from '@/lib/job-routes'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { signalVariant } from '@/lib/signals'
import type { JobSummary } from '@/types/api'

function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return iso
  }
}

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const total = Math.round(seconds)
  if (total < 60) return `${total} 秒`
  return `${Math.floor(total / 60)} 分 ${total % 60} 秒`
}

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '排队中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

const SIGNAL_FILTERS = ['ALL', 'BUY', 'SELL', 'HOLD'] as const

export function HistoryPage() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<JobSummary[]>([])
  const [filter, setFilter] = useState('')
  const [signalFilter, setSignalFilter] = useState<(typeof SIGNAL_FILTERS)[number]>('ALL')
  const [selected, setSelected] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setLoading(true)
    fetchJobs()
      .then((res) => setJobs(res.jobs))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = useMemo(() => {
    const q = filter.trim().toUpperCase()
    return jobs.filter((j) => {
      if (q && !j.ticker.toUpperCase().includes(q)) return false
      if (signalFilter !== 'ALL' && j.signal !== signalFilter) return false
      return true
    })
  }, [jobs, filter, signalFilter])

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id)
      if (prev.length >= 2) return [prev[1], id]
      return [...prev, id]
    })
  }

  const handleCompare = () => {
    if (selected.length !== 2) return
    navigate(`/history/compare?a=${selected[0]}&b=${selected[1]}`)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>分析历史</CardTitle>
          <CardDescription>最近 {jobs.length} 条 · 勾选 2 条可对比</CardDescription>
        </div>
        <Button
          disabled={selected.length !== 2}
          title={selected.length !== 2 ? '请勾选 2 条已完成记录' : undefined}
          onClick={handleCompare}
        >
          对比选中 {selected.length > 0 ? `(${selected.length}/2)` : ''}
        </Button>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2 sm:max-w-xs">
            <Label htmlFor="history-filter">筛选代码</Label>
            <Input
              id="history-filter"
              type="text"
              placeholder="如 000021.SZ"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              autoComplete="off"
            />
          </div>

          <Tabs
            value={signalFilter}
            onValueChange={(v) => setSignalFilter(v as (typeof SIGNAL_FILTERS)[number])}
          >
            <TabsList>
              {SIGNAL_FILTERS.map((s) => (
                <TabsTrigger key={s} value={s}>
                  {s === 'ALL' ? '全部' : s}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>

        {loading && <p className="text-sm text-muted-foreground">加载中…</p>}
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && filtered.length === 0 && (
          <p className="text-sm text-muted-foreground">
            暂无历史记录，去
            <Button variant="link" size="sm" className="h-auto px-1" render={<Link to="/analyze" />}>
              发起分析
            </Button>
            创建第一条记录吧。
          </p>
        )}

        {!loading && !error && filtered.length > 0 && (
          <div className="spotify-panel overflow-x-auto">
            <table className="spotify-table w-full text-sm">
              <thead>
                <tr>
                  <th aria-label="选择" />
                  <th>代码</th>
                  <th>分析日</th>
                  <th>信号</th>
                  <th>状态</th>
                  <th>耗时</th>
                  <th>创建时间</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((job) => (
                  <tr key={job.id}>
                    <td className="px-3 py-2">
                      {job.status === 'completed' ? (
                        <Checkbox
                          checked={selected.includes(job.id)}
                          onCheckedChange={() => toggleSelect(job.id)}
                          aria-label={`选择 ${job.ticker} ${job.trade_date}`}
                        />
                      ) : job.status === 'failed' ? (
                        <Tooltip>
                          <TooltipTrigger
                            render={
                              <span className="inline-block size-4 rounded border border-dashed border-muted-foreground/40" />
                            }
                          />
                          <TooltipContent>仅已完成报告可对比</TooltipContent>
                        </Tooltip>
                      ) : null}
                    </td>
                    <td className="px-3 py-2 font-mono">{job.ticker}</td>
                    <td className="px-3 py-2">{job.trade_date}</td>
                    <td className="px-3 py-2">
                      {job.signal ? (
                        <Badge variant={signalVariant(job.signal)}>{job.signal}</Badge>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant="outline">{statusLabel(job.status)}</Badge>
                    </td>
                    <td className="px-3 py-2">{formatDuration(job.duration_sec)}</td>
                    <td className="px-3 py-2 text-muted-foreground">{formatTime(job.created_at)}</td>
                    <td className="px-3 py-2">
                      {job.status === 'completed' ? (
                        <Button variant="link" size="sm" render={<Link to={`/report/${job.id}`} />}>
                          查看报告
                        </Button>
                      ) : job.status === 'running' || job.status === 'pending' || job.status === 'queued' ? (
                        <Button variant="link" size="sm" render={<Link to={`/run/${job.id}`} />}>
                          查看进度
                        </Button>
                      ) : job.status === 'failed' ? (
                        <div className="flex flex-wrap gap-1">
                          <Button variant="link" size="sm" render={<Link to={`/run/${job.id}`} />}>
                            查看原因
                          </Button>
                          <Button
                            variant="link"
                            size="sm"
                            render={<Link to={analyzeRetryHref(job.ticker, job.trade_date)} />}
                          >
                            重新分析
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
