import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { CalendarClock, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  createScheduledRun,
  deleteScheduledRun,
  fetchVibeHealth,
  listScheduledRuns,
} from '@/api/vibeClient'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { ScheduledRun } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'
import { cn } from '@/lib/utils'

const SCHEDULE_PRESETS = [
  { label: '每 1 小时', value: '3600000', kind: 'interval' as const },
  { label: '每 6 小时', value: '21600000', kind: 'interval' as const },
  { label: '每 24 小时', value: '86400000', kind: 'interval' as const },
  { label: '每天 09:00', value: '0 9 * * *', kind: 'cron' as const },
  { label: '每 6 小时 (cron)', value: '0 */6 * * *', kind: 'cron' as const },
  { label: '每周一 09:00', value: '0 9 * * 1', kind: 'cron' as const },
]

function formatEpochMs(ms: number): string {
  if (!ms) return '—'
  try {
    return new Date(ms).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return String(ms)
  }
}

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const s = status.toLowerCase()
  if (s === 'completed' || s === 'pending') return 'default'
  if (s === 'running') return 'secondary'
  if (s === 'failed' || s === 'cancelled') return 'destructive'
  return 'outline'
}

export function ResearchScheduledPage() {
  const [vibeOnline, setVibeOnline] = useState<boolean | null>(null)
  const [jobs, setJobs] = useState<ScheduledRun[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [creating, setCreating] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [prompt, setPrompt] = useState('')
  const [scheduleKind, setScheduleKind] = useState<'interval' | 'cron' | 'custom'>('interval')
  const [schedulePreset, setSchedulePreset] = useState(SCHEDULE_PRESETS[0].value)
  const [customSchedule, setCustomSchedule] = useState('')

  const intervalPresets = SCHEDULE_PRESETS.filter((p) => p.kind === 'interval')
  const cronPresets = SCHEDULE_PRESETS.filter((p) => p.kind === 'cron')

  const schedule =
    scheduleKind === 'custom'
      ? customSchedule.trim()
      : scheduleKind === 'cron'
        ? (cronPresets.find((p) => p.value === schedulePreset)?.value ?? cronPresets[0]?.value ?? '')
        : (intervalPresets.find((p) => p.value === schedulePreset)?.value ??
          intervalPresets[0]?.value ??
          '')

  const refresh = useCallback(async (silent = false) => {
    if (!silent) setRefreshing(true)
    setError(null)
    try {
      const rows = await listScheduledRuns({ limit: 100 })
      setJobs(rows)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '加载失败'))
      setJobs([])
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [])

  useEffect(() => {
    fetchVibeHealth().then(setVibeOnline)
    void refresh()
  }, [refresh])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    if (!prompt.trim()) {
      toast.error('请输入研究提示词')
      return
    }
    if (!schedule) {
      toast.error('请设置调度表达式')
      return
    }
    setCreating(true)
    try {
      await createScheduledRun({ prompt: prompt.trim(), schedule })
      setPrompt('')
      toast.success('定时任务已创建')
      await refresh(true)
    } catch (err) {
      toast.error(humanizeError(err instanceof Error ? err.message : '创建失败'))
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (jobId: string) => {
    setDeletingId(jobId)
    try {
      await deleteScheduledRun(jobId)
      toast.success('已删除')
      setJobs((prev) => prev.filter((j) => j.id !== jobId))
    } catch (err) {
      toast.error(humanizeError(err instanceof Error ? err.message : '删除失败'))
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
            <CalendarClock className="size-3.5" />
            定时研究
          </div>
          <Badge variant={vibeOnline ? 'outline' : 'destructive'}>
            Vibe {vibeOnline ? '在线' : vibeOnline === false ? '离线' : '…'}
          </Badge>
        </div>
        <h2 className="text-lg font-semibold">定时任务</h2>
        <p className="text-sm text-muted-foreground">
          按计划自动向 Vibe Agent 发送研究提示词。实际执行需在侧车启用{' '}
          <code className="text-xs">VIBE_TRADING_ENABLE_SCHEDULER=1</code>。
        </p>
      </div>

      {vibeOnline === false && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Vibe 侧车未连接，无法管理定时任务。
        </div>
      )}

      <form onSubmit={handleCreate} className="space-y-4 rounded-xl border bg-card p-4">
        <h3 className="text-sm font-medium">新建任务</h3>
        <label className="block space-y-1 text-sm">
          <span className="text-muted-foreground">研究提示词</span>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={3}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="例：每日复盘沪深300龙头股的动量与估值变化，输出简要结论"
          />
        </label>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="space-y-1 text-sm">
            <span className="text-muted-foreground">调度类型</span>
            <select
              value={scheduleKind}
              onChange={(e) => {
                const kind = e.target.value as 'interval' | 'cron' | 'custom'
                setScheduleKind(kind)
                if (kind === 'interval') setSchedulePreset(intervalPresets[0]?.value ?? '')
                if (kind === 'cron') setSchedulePreset(cronPresets[0]?.value ?? '')
              }}
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            >
              <option value="interval">固定间隔（毫秒）</option>
              <option value="cron">Cron 表达式</option>
              <option value="custom">自定义</option>
            </select>
          </label>

          {scheduleKind !== 'custom' ? (
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">预设</span>
              <select
                value={schedulePreset}
                onChange={(e) => setSchedulePreset(e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              >
                {SCHEDULE_PRESETS.filter((p) => p.kind === scheduleKind).map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label} — {p.value}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="space-y-1 text-sm">
              <span className="text-muted-foreground">调度表达式</span>
              <Input
                value={customSchedule}
                onChange={(e) => setCustomSchedule(e.target.value)}
                placeholder="3600000 或 0 9 * * *"
              />
            </label>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          将使用调度：<code className="font-mono">{schedule || '—'}</code>
        </p>

        <Button type="submit" disabled={creating || vibeOnline === false}>
          {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          创建任务
        </Button>
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium">任务列表</h3>
          <Button
            size="sm"
            variant="outline"
            disabled={refreshing}
            onClick={() => void refresh()}
          >
            <RefreshCw className={cn('size-3.5', refreshing && 'animate-spin')} />
            刷新
          </Button>
        </div>

        {error && (
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : jobs.length === 0 ? (
          <p className="rounded-xl border py-12 text-center text-sm text-muted-foreground">
            暂无定时任务
          </p>
        ) : (
          <div className="overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">提示词</th>
                  <th className="hidden px-3 py-2 md:table-cell">调度</th>
                  <th className="hidden px-3 py-2 lg:table-cell">下次运行</th>
                  <th className="px-3 py-2">状态</th>
                  <th className="w-12 px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="max-w-xs px-3 py-2">
                      <p className="line-clamp-2 text-xs">{job.prompt}</p>
                      <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                        {job.id.slice(0, 8)}…
                      </p>
                    </td>
                    <td className="hidden px-3 py-2 font-mono text-xs md:table-cell">
                      {job.schedule}
                    </td>
                    <td className="hidden px-3 py-2 text-xs text-muted-foreground lg:table-cell">
                      {formatEpochMs(job.next_run_at)}
                    </td>
                    <td className="px-3 py-2">
                      <Badge variant={statusVariant(job.status)}>{job.status}</Badge>
                    </td>
                    <td className="px-3 py-2">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="size-8 text-destructive hover:text-destructive"
                        disabled={deletingId === job.id}
                        onClick={() => void handleDelete(job.id)}
                        aria-label="删除"
                      >
                        {deletingId === job.id ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="size-3.5" />
                        )}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
