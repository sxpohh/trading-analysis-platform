import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  cancelSwarmRun,
  createSwarmRun,
  fetchSwarmRun,
  listSwarmPresets,
  listSwarmRuns,
  subscribeSwarmEvents,
} from '@/api/vibeClient'
import { SafeMarkdown } from '@/components/SafeMarkdown'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { SwarmPreset, SwarmRunDetail, SwarmRunSummary, VibeSSEPayload } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

type EventLine = { id: string; text: string }

function formatSwarmEvent(type: string, data: VibeSSEPayload): string {
  if (data.message && typeof data.message === 'string') return data.message
  if (data.content && typeof data.content === 'string') return data.content
  const agent = data.agent_id ?? data.agent ?? data.worker
  const status = data.status
  if (agent || status) {
    return `[${type}] ${[agent, status].filter(Boolean).join(' · ')}`
  }
  return `[${type}] ${JSON.stringify(data).slice(0, 200)}`
}

function statusVariant(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  const s = status.toLowerCase()
  if (s === 'completed' || s === 'success') return 'default'
  if (s === 'failed' || s === 'cancelled') return 'destructive'
  if (s === 'running') return 'secondary'
  return 'outline'
}

export function ResearchSwarmPage() {
  const [searchParams] = useSearchParams()
  const presetFromUrl = searchParams.get('preset')?.trim() ?? ''
  const targetFromUrl = searchParams.get('target')?.trim() ?? searchParams.get('ticker')?.trim() ?? ''

  const [presets, setPresets] = useState<SwarmPreset[]>([])
  const [history, setHistory] = useState<SwarmRunSummary[]>([])
  const [selectedPreset, setSelectedPreset] = useState('')
  const [vars, setVars] = useState<Record<string, string>>({})
  const [activeRunId, setActiveRunId] = useState<string | null>(null)
  const [runDetail, setRunDetail] = useState<SwarmRunDetail | null>(null)
  const [events, setEvents] = useState<EventLine[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const unsubscribeRef = useRef<(() => void) | null>(null)
  const pollRef = useRef<number | null>(null)

  const preset = useMemo(
    () => presets.find((p) => p.name === selectedPreset),
    [presets, selectedPreset],
  )

  const refreshRun = useCallback(async (runId: string) => {
    const detail = await fetchSwarmRun(runId)
    setRunDetail(detail)
    return detail
  }, [])

  const attachStream = useCallback(
    (runId: string) => {
      unsubscribeRef.current?.()
      setEvents([])
      setStreaming(true)
      unsubscribeRef.current = subscribeSwarmEvents(
        runId,
        (type, data) => {
          setEvents((prev) => [
            ...prev,
            { id: `${Date.now()}-${prev.length}`, text: formatSwarmEvent(type, data) },
          ])
          if (type === 'done') {
            setStreaming(false)
            void refreshRun(runId)
          }
        },
        (err) => {
          setStreaming(false)
          setError(humanizeError(err.message))
        },
      )
    },
    [refreshRun],
  )

  const selectRun = useCallback(
    async (runId: string) => {
      setActiveRunId(runId)
      setError(null)
      await refreshRun(runId)
      attachStream(runId)
    },
    [attachStream, refreshRun],
  )

  useEffect(() => {
    listSwarmPresets()
      .then((items) => {
        setPresets(items)
        const initial =
          presetFromUrl && items.some((p) => p.name === presetFromUrl)
            ? presetFromUrl
            : items.find((p) => p.name === 'investment_committee')?.name ?? items[0]?.name ?? ''
        setSelectedPreset(initial)
      })
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载预设失败')))
    listSwarmRuns(20)
      .then(setHistory)
      .catch(() => setHistory([]))
    return () => {
      unsubscribeRef.current?.()
      if (pollRef.current) window.clearInterval(pollRef.current)
    }
  }, [presetFromUrl])

  useEffect(() => {
    if (!preset) return
    setVars((prev) => {
      const next: Record<string, string> = {}
      for (const v of preset.variables) {
        if (v.name === 'target' && targetFromUrl) next[v.name] = targetFromUrl
        else if (v.name === 'market' && targetFromUrl) next[v.name] = 'A-shares'
        else next[v.name] = prev[v.name] ?? ''
      }
      return next
    })
  }, [preset, targetFromUrl])

  useEffect(() => {
    if (!activeRunId || !streaming) return
    pollRef.current = window.setInterval(() => {
      void refreshRun(activeRunId)
    }, 4000)
    return () => {
      if (pollRef.current) window.clearInterval(pollRef.current)
    }
  }, [activeRunId, streaming, refreshRun])

  const handleStart = async () => {
    if (!selectedPreset || !preset) return
    for (const v of preset.variables) {
      if (v.required && !vars[v.name]?.trim()) {
        setError(`请填写：${v.name}`)
        return
      }
    }
    setBusy(true)
    setError(null)
    try {
      const created = await createSwarmRun(selectedPreset, vars)
      const runs = await listSwarmRuns(20)
      setHistory(runs)
      await selectRun(created.id)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '启动失败'))
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = async () => {
    if (!activeRunId) return
    await cancelSwarmRun(activeRunId)
    setStreaming(false)
    await refreshRun(activeRunId)
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-4 lg:flex-row">
      <aside className="w-full shrink-0 space-y-4 lg:w-72">
        <section className="space-y-2 rounded-xl border border-border/60 p-3">
          <label className="text-xs font-medium text-muted-foreground">联队预设</label>
          <select
            className="w-full rounded-md border border-border bg-background px-2 py-2 text-sm"
            value={selectedPreset}
            onChange={(e) => setSelectedPreset(e.target.value)}
          >
            {presets.map((p) => (
              <option key={p.name} value={p.name}>
                {p.title} ({p.agent_count} agents)
              </option>
            ))}
          </select>
          {preset && (
            <p className="text-xs text-muted-foreground">{preset.description}</p>
          )}
        </section>

        {preset && preset.variables.length > 0 && (
          <section className="space-y-2 rounded-xl border border-border/60 p-3">
            {preset.variables.map((v) => (
              <label key={v.name} className="block space-y-1 text-sm">
                <span className="font-medium">
                  {v.name}
                  {v.required && <span className="text-destructive"> *</span>}
                </span>
                <Input
                  value={vars[v.name] ?? ''}
                  onChange={(e) => setVars((prev) => ({ ...prev, [v.name]: e.target.value }))}
                  placeholder={v.description}
                />
              </label>
            ))}
          </section>
        )}

        <Button className="w-full" onClick={() => void handleStart()} disabled={busy || !selectedPreset}>
          {busy ? '启动中…' : '启动联队'}
        </Button>

        <section className="space-y-1">
          <p className="px-1 text-xs font-medium text-muted-foreground">历史运行</p>
          <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-border/60 p-2 text-sm">
            {history.length === 0 && (
              <li className="px-2 py-2 text-muted-foreground">暂无记录</li>
            )}
            {history.map((h) => (
              <li key={h.id}>
                <button
                  type="button"
                  onClick={() => void selectRun(h.id)}
                  className={`w-full rounded-md px-2 py-2 text-left hover:bg-secondary/50 ${
                    activeRunId === h.id ? 'bg-secondary font-medium' : ''
                  }`}
                >
                  <div className="truncate">{h.preset_name}</div>
                  <div className="text-xs text-muted-foreground">
                    {h.completed_count}/{h.task_count} · {h.status}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </aside>

      <section className="flex min-w-0 flex-1 flex-col rounded-xl border border-border/60 bg-card/30">
        {error && (
          <div className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        {runDetail && (
          <div className="flex flex-wrap items-center gap-2 border-b border-border/60 px-4 py-2">
            <Badge variant={statusVariant(runDetail.status)}>{runDetail.status}</Badge>
            <span className="font-mono text-xs text-muted-foreground">{runDetail.id}</span>
            {streaming && (
              <Button size="sm" variant="outline" onClick={() => void handleCancel()}>
                取消
              </Button>
            )}
          </div>
        )}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {!activeRunId && (
            <p className="text-sm text-muted-foreground">选择预设并启动联队，或从历史记录中打开</p>
          )}

          {runDetail && runDetail.tasks.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">任务进度</h3>
              <ul className="space-y-2">
                {runDetail.tasks.map((t) => (
                  <li
                    key={t.id}
                    className="rounded-lg border border-border/50 px-3 py-2 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{t.title || t.agent_id || t.id}</span>
                      <Badge variant={statusVariant(t.status)}>{t.status}</Badge>
                    </div>
                    {t.result_preview && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {t.result_preview}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {events.length > 0 && (
            <div className="space-y-1">
              <h3 className="text-sm font-semibold">实时事件</h3>
              {events.map((e) => (
                <p key={e.id} className="rounded-md bg-secondary/30 px-2 py-1 font-mono text-xs">
                  {e.text}
                </p>
              ))}
            </div>
          )}

          {runDetail?.final_report && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold">最终报告</h3>
              <SafeMarkdown content={runDetail.final_report} />
            </div>
          )}

          {streaming && (
            <p className="text-xs text-muted-foreground animate-pulse">联队运行中…</p>
          )}
        </div>
      </section>
    </div>
  )
}
