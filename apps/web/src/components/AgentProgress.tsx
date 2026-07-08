import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import { Check, Circle, Loader2, X } from 'lucide-react'
import type { AgentEvent } from '@/types/api'
import { EventMessage, eventStableKey } from '@/components/EventMessage'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Progress, ProgressLabel } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { analyzeRetryHref } from '@/lib/job-routes'
import { setRunPageTitle } from '@/lib/run-page-meta'
import { ANALYSIS_PHASES, derivePhaseStates, estimateEtaMinutes } from '@/utils/phases'
import { cn } from '@/lib/utils'

export type RunDisplayStatus = 'connecting' | 'queued' | 'running' | 'done' | 'error'

type AgentProgressProps = {
  ticker: string
  tradeDate?: string
  events: AgentEvent[]
  status: RunDisplayStatus
  errorMessage?: string | null
  onBack?: () => void
  notificationBanner?: React.ReactNode
}

const STATUS_LABEL: Record<RunDisplayStatus, string> = {
  connecting: '连接中',
  queued: '排队中',
  running: '运行中',
  done: '已完成',
  error: '异常',
}

const TITLE_SUFFIX: Record<RunDisplayStatus, string> = {
  connecting: '正在连接',
  queued: '排队等待',
  running: '分析进行中',
  done: '分析完成',
  error: '分析失败',
}

function badgeVariant(status: RunDisplayStatus): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'error') return 'destructive'
  if (status === 'done') return 'secondary'
  if (status === 'running') return 'default'
  return 'outline'
}

function phaseItemClass(st: string): string {
  if (st === 'running') return 'spotify-list-item spotify-list-item-active'
  if (st === 'completed') return 'spotify-list-item text-muted-foreground'
  if (st === 'failed') return 'spotify-list-item border border-destructive/30 text-destructive'
  return 'spotify-list-item text-muted-foreground/70'
}

function PhaseIcon({ st }: { st: string }) {
  if (st === 'completed') return <Check className="size-3.5 shrink-0 text-primary" aria-hidden />
  if (st === 'running') return <Loader2 className="size-3.5 shrink-0 animate-spin text-primary" aria-hidden />
  if (st === 'failed') return <X className="size-3.5 shrink-0 text-destructive" aria-hidden />
  return <Circle className="size-3.5 shrink-0 text-muted-foreground/40" aria-hidden />
}

function isDisplayableEvent(ev: AgentEvent): boolean {
  return (
    ev.type === 'message' ||
    ev.type === 'phase' ||
    ev.type === 'error' ||
    ev.type === 'debate' ||
    ev.type === 'agent_thinking' ||
    ev.type === 'agent_start' ||
    ev.type === 'agent_done'
  )
}

export function AgentProgress({
  ticker,
  tradeDate,
  events,
  status,
  errorMessage,
  onBack,
  notificationBanner,
}: AgentProgressProps) {
  const logEndRef = useRef<HTMLDivElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)
  const isError = status === 'error'
  const isActive = status === 'running' || status === 'connecting' || status === 'queued'
  const phaseStates = useMemo(
    () => derivePhaseStates(events, { failed: isError }),
    [events, isError],
  )

  const completedCount = useMemo(
    () => ANALYSIS_PHASES.filter((p) => phaseStates[p.id] === 'completed').length,
    [phaseStates],
  )

  const progressPct = useMemo(() => {
    if (isError) return 0
    return Math.round((completedCount / ANALYSIS_PHASES.length) * 100)
  }, [completedCount, isError])

  const eta = useMemo(() => (isActive ? estimateEtaMinutes(progressPct) : '—'), [isActive, progressPct])

  const displayEvents = useMemo(() => events.filter(isDisplayableEvent), [events])

  useEffect(() => {
    setRunPageTitle(status)
  }, [status])

  useEffect(() => {
    if (!isActive) return
    logEndRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' })
  }, [displayEvents.length, isActive])

  useEffect(() => {
    if (isError) errorRef.current?.focus()
  }, [isError, errorMessage])

  return (
    <article className="report-page w-full space-y-6">
      <header className="report-masthead flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="eyebrow">分析任务</p>
          <h1 className="text-xl font-semibold">
            {ticker} · {TITLE_SUFFIX[status]}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isError
              ? '任务已停止，可查看原因后重新发起分析'
              : `多智能体协作 · 阶段 ${completedCount}/${ANALYSIS_PHASES.length} · 预计剩余 ${eta}`}
          </p>
        </div>
        <Badge variant={badgeVariant(status)}>{STATUS_LABEL[status]}</Badge>
      </header>

      {notificationBanner}

      {errorMessage && (
        <div
          ref={errorRef}
          tabIndex={-1}
          className="flex flex-col gap-3 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-4 text-sm text-destructive sm:flex-row sm:items-center sm:justify-between"
          role="alert"
        >
          <span>{errorMessage}</span>
          <div className="flex flex-wrap gap-2">
            {onBack && (
              <Button variant="outline" size="sm" onClick={onBack}>
                返回工作台
              </Button>
            )}
            <Button variant="default" size="sm" render={<Link to={analyzeRetryHref(ticker, tradeDate)} />}>
              重新分析
            </Button>
          </div>
        </div>
      )}

      {!isError && (
        <div className="space-y-2">
          <Progress
            value={progressPct}
            aria-label="分析进度"
            aria-valuenow={progressPct}
            aria-valuetext={`分析进度 ${progressPct}%`}
            className="w-full [&>[data-slot=progress-track]]:h-2"
          >
            <div className="flex w-full items-center justify-between gap-2 text-sm">
              <ProgressLabel>分析进度</ProgressLabel>
              <span className="text-muted-foreground tabular-nums">{progressPct}%</span>
            </div>
          </Progress>
        </div>
      )}

      {status === 'running' && (
        <div className="space-y-2 border-t border-border/30 pt-4 text-sm text-muted-foreground">
          <p>可关闭本页，分析会在后台继续。开启浏览器通知可在完成后提醒你。</p>
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            <Button variant="link" size="sm" className="h-auto p-0" render={<Link to="/queue" />}>
              查看队列
            </Button>
            <Button variant="link" size="sm" className="h-auto p-0" render={<Link to="/history" />}>
              历史记录
            </Button>
            <Button variant="link" size="sm" className="h-auto p-0" render={<Link to="/" />}>
              工作台
            </Button>
          </div>
        </div>
      )}

      {status === 'queued' && (
        <p className="text-sm text-muted-foreground">
          任务在队列中等待，前方有其他分析在执行。可前往
          <Button variant="link" size="sm" className="h-auto px-1" render={<Link to="/queue" />}>
            任务队列
          </Button>
          查看顺序。
        </p>
      )}

      <div className="grid min-w-0 gap-6 md:grid-cols-[minmax(240px,280px)_minmax(0,1fr)]">
        <aside aria-label="分析阶段" className="order-2 md:order-1">
          <p className="mb-2 text-xs font-medium text-muted-foreground">
            阶段进度 {completedCount}/{ANALYSIS_PHASES.length}
          </p>
          <ul className="flex flex-col gap-1.5" role="list">
            {ANALYSIS_PHASES.map((phase) => {
              const st = phaseStates[phase.id]
              return (
                <li
                  key={phase.id}
                  aria-current={st === 'running' ? 'step' : undefined}
                  className={cn('flex flex-col gap-0.5 rounded-lg px-3 py-2 text-sm transition-colors', phaseItemClass(st))}
                >
                  <div className="flex items-center gap-2">
                    <PhaseIcon st={st} />
                    <span className="min-w-0 font-medium">{phase.label}</span>
                  </div>
                  {st === 'running' && (
                    <span className="pl-5 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                      {phase.hint}
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </aside>

        <div className="order-1 flex min-h-[20rem] min-w-0 flex-col gap-4 md:order-2">
          <ScrollArea className="h-[22.5rem] min-w-0 rounded-lg border border-border/40 bg-card/50 p-2">
            <div
              className="flex min-w-0 flex-col gap-2"
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="分析事件日志"
            >
              {displayEvents.length === 0 && (
                <p className="p-2 text-sm text-muted-foreground">
                  {status === 'queued' ? '排队中，等待执行…' : '等待智能体响应…'}
                </p>
              )}
              {displayEvents.map((ev, i) => (
                <EventMessage
                  key={eventStableKey(ev, i)}
                  event={ev}
                  collapseWhenIdle={status === 'done' || status === 'error'}
                />
              ))}
              <div ref={logEndRef} />
            </div>
          </ScrollArea>
        </div>
      </div>
    </article>
  )
}
