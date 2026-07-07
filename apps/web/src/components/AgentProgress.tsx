import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import type { AgentEvent } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { ANALYSIS_PHASES, derivePhaseStates, estimateEtaMinutes } from '@/utils/phases'
import { cn } from '@/lib/utils'

type AgentProgressProps = {
  ticker: string
  events: AgentEvent[]
  status: 'connecting' | 'running' | 'done' | 'error'
  errorMessage?: string | null
  onBack?: () => void
}

const STATUS_LABEL: Record<AgentProgressProps['status'], string> = {
  connecting: '连接中',
  running: '运行中',
  done: '已完成',
  error: '异常',
}

const PHASE_CLASS: Record<string, string> = {
  completed: 'font-normal text-white',
  running: 'bg-popover font-bold text-white',
  pending: 'font-normal text-muted-foreground',
}

export function AgentProgress({ ticker, events, status, errorMessage, onBack }: AgentProgressProps) {
  const logRef = useRef<HTMLDivElement>(null)
  const phaseStates = useMemo(() => derivePhaseStates(events), [events])

  const progressPct = useMemo(() => {
    const completed = ANALYSIS_PHASES.filter((p) => phaseStates[p.id] === 'completed').length
    return Math.round((completed / ANALYSIS_PHASES.length) * 100)
  }, [phaseStates])

  const eta = useMemo(() => estimateEtaMinutes(progressPct), [progressPct])

  const runningPhase = useMemo(
    () => ANALYSIS_PHASES.find((p) => phaseStates[p.id] === 'running'),
    [phaseStates],
  )

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [events])

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>
            {ticker} · 分析进行中
          </CardTitle>
          <CardDescription>
            多智能体协作 · 进度 {progressPct}% · 预计剩余 {eta}
          </CardDescription>
        </div>
        <Badge variant={status === 'error' ? 'destructive' : 'outline'}>
          {STATUS_LABEL[status]}
        </Badge>
      </CardHeader>

      <CardContent className="space-y-4">
        {errorMessage && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive shadow-[0_8px_8px_rgba(0,0,0,0.3)]"
            role="alert"
          >
            <span>{errorMessage}</span>
            {onBack && (
              <Button variant="outline" size="sm" onClick={onBack}>
                返回
              </Button>
            )}
          </div>
        )}

        <Progress value={progressPct} aria-label="分析进度" className="w-full [&>[data-slot=progress-track]]:w-full" />

        <p className="text-xs text-muted-foreground">
          {runningPhase ? `当前：${runningPhase.label} — ${runningPhase.hint}` : '智能体正在准备…'}
        </p>

        <p className="text-xs text-muted-foreground">
          可关闭本页，分析会在后台继续。{' '}
          <Link to="/queue" className="spotify-link">
            查看队列
          </Link>
          {' · '}
          <Link to="/history" className="spotify-link">
            历史记录
          </Link>
          {' · '}
          <Link to="/" className="spotify-link">
            工作台
          </Link>
        </p>

        <div className="grid gap-4 sm:grid-cols-[11rem_1fr]">
          <aside aria-label="分析阶段">
            <ul className="flex flex-col gap-2">
              {ANALYSIS_PHASES.map((phase) => {
                const st = phaseStates[phase.id]
                return (
                  <li
                    key={phase.id}
                    className={cn(
                      'flex items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors',
                      PHASE_CLASS[st] ?? PHASE_CLASS.pending,
                    )}
                  >
                    <span
                      className={cn(
                        'size-2 shrink-0 rounded-full',
                        st === 'completed' && 'bg-white',
                        st === 'running' && 'bg-white shadow-[0_0_0_2px_var(--ring)]',
                        st !== 'completed' && st !== 'running' && 'bg-muted-foreground/40',
                      )}
                    />
                    <span className="flex-1">{phase.label}</span>
                    {st === 'running' && (
                      <span className="text-[0.65rem] text-muted-foreground">{phase.hint}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </aside>

          <div className="flex flex-col gap-4">
            <div className="relative flex h-[4.5rem] items-center justify-center rounded-lg bg-secondary shadow-[0_8px_8px_rgba(0,0,0,0.3)]">
              <div className="size-11 animate-pulse rounded-full shadow-[inset_0_0_0_2px_var(--ring)]" />
              <p className="absolute bottom-2 text-[0.7rem] text-muted-foreground">多智能体协作</p>
            </div>

            <div
              className="spotify-panel flex max-h-[22.5rem] flex-col gap-px"
              ref={logRef}
            >
              {events.length === 0 && (
                <p className="p-4 text-sm text-muted-foreground">等待智能体响应…</p>
              )}
              {events
                .filter((ev) => ev.type === 'message' || ev.type === 'phase')
                .map((ev, i) => (
                  <article key={i} className="px-4 py-2">
                    <span className="text-xs font-bold text-muted-foreground">{ev.agent}</span>
                    <p className="mt-0.5 text-sm text-foreground">{ev.message}</p>
                  </article>
                ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
