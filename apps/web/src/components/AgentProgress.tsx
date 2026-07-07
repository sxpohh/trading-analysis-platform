import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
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

const AGENT_COLORS: Record<string, string> = {
  'Market Analyst': '#22c55e',
  'News Analyst': '#3b82f6',
  'Bull Researcher': '#f59e0b',
  'Bear Researcher': '#ef4444',
  'Research Manager': '#a855f7',
  'Risk Manager': '#06b6d4',
  System: '#94a3b8',
  Tool: '#64748b',
  Assistant: '#22d3ee',
}

const STATUS_LABEL: Record<AgentProgressProps['status'], string> = {
  connecting: '连接中',
  running: '运行中',
  done: '已完成',
  error: '异常',
}

export function AgentProgress({ ticker, events, status, errorMessage, onBack }: AgentProgressProps) {
  const logRef = useRef<HTMLDivElement>(null)
  const phaseRefs = useRef<Record<string, HTMLLIElement | null>>({})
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

  useEffect(() => {
    for (const phase of ANALYSIS_PHASES) {
      const el = phaseRefs.current[phase.id]
      if (!el) continue
      if (phaseStates[phase.id] === 'running') {
        gsap.fromTo(el, { scale: 1 }, { scale: 1.02, duration: 0.3, yoyo: true, repeat: 1 })
      }
      if (phaseStates[phase.id] === 'completed') {
        gsap.fromTo(el, { opacity: 0.6 }, { opacity: 1, duration: 0.4 })
      }
    }
  }, [phaseStates])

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
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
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
          <Link to="/queue" className="text-primary underline-offset-4 hover:underline">
            查看队列
          </Link>
          {' · '}
          <Link to="/history" className="text-primary underline-offset-4 hover:underline">
            历史记录
          </Link>
          {' · '}
          <Link to="/" className="text-primary underline-offset-4 hover:underline">
            工作台
          </Link>
        </p>

        <div className="theater-layout">
          <aside className="phase-timeline" aria-label="分析阶段">
            <ul>
              {ANALYSIS_PHASES.map((phase) => {
                const st = phaseStates[phase.id]
                return (
                  <li
                    key={phase.id}
                    ref={(el) => {
                      phaseRefs.current[phase.id] = el
                    }}
                    className={cn('phase-item', `phase-${st}`)}
                  >
                    <span className="phase-dot" />
                    <span className="phase-label">{phase.label}</span>
                    {st === 'running' && <span className="phase-hint">{phase.hint}</span>}
                  </li>
                )
              })}
            </ul>
          </aside>

          <div className="theater-main">
            <div className="theater-stage">
              <div className="pulse-ring" />
              <p className="stage-label">多智能体协作</p>
            </div>

            <div className="event-log rounded-lg border bg-muted/20" ref={logRef}>
              {events.length === 0 && (
                <p className="event-placeholder p-4 text-sm text-muted-foreground">
                  等待智能体响应…
                </p>
              )}
              {events
                .filter((ev) => ev.type === 'message' || ev.type === 'phase')
                .map((ev, i) => (
                  <article key={i} className={`event event-${ev.type} border-b px-4 py-2 last:border-0`}>
                    <span
                      className="event-agent text-xs font-medium"
                      style={{ color: AGENT_COLORS[ev.agent] ?? '#94a3b8' }}
                    >
                      {ev.agent}
                    </span>
                    <p className="event-message mt-0.5 text-sm">{ev.message}</p>
                  </article>
                ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
