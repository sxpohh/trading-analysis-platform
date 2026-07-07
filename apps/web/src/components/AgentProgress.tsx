import { useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import gsap from 'gsap'
import type { AgentEvent } from '../types/api'
import { ANALYSIS_PHASES, derivePhaseStates, estimateEtaMinutes } from '../utils/phases'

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
    <section className="panel progress-panel">
      <header className="panel-header">
        <div>
          <h2>{ticker} · 分析进行中</h2>
          <p className="subtitle-sm">多智能体协作 · 进度 {progressPct}% · 预计剩余 {eta}</p>
        </div>
        <span className={`status-badge status-${status}`}>
          {status === 'connecting' && '连接中'}
          {status === 'running' && '运行中'}
          {status === 'done' && '已完成'}
          {status === 'error' && '异常'}
        </span>
      </header>

      {errorMessage && (
        <div className="error-banner" role="alert">
          {errorMessage}
          {onBack && (
            <button type="button" className="btn-ghost" onClick={onBack}>
              返回
            </button>
          )}
        </div>
      )}

      <div className="eta-bar" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
        <div className="eta-bar-fill" style={{ width: `${progressPct}%` }} />
      </div>
      <p className="eta-hint">
        {runningPhase ? `当前：${runningPhase.label} — ${runningPhase.hint}` : '智能体正在准备…'}
      </p>
      <p className="resume-hint">
        可关闭本页，分析会在后台继续。
        <Link to="/queue">查看队列</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/history">历史记录</Link>
        <span aria-hidden="true"> · </span>
        <Link to="/">工作台</Link>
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
                  className={`phase-item phase-${st}`}
                >
                  <span className="phase-dot" />
                  <span className="phase-label">{phase.label}</span>
                  {st === 'running' && (
                    <span className="phase-hint">{phase.hint}</span>
                  )}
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

          <div className="event-log" ref={logRef}>
            {events.length === 0 && (
              <p className="event-placeholder">等待智能体响应…</p>
            )}
            {events
              .filter((ev) => ev.type === 'message' || ev.type === 'phase')
              .map((ev, i) => (
                <article key={i} className={`event event-${ev.type}`}>
                  <span
                    className="event-agent"
                    style={{ color: AGENT_COLORS[ev.agent] ?? '#94a3b8' }}
                  >
                    {ev.agent}
                  </span>
                  <p className="event-message">{ev.message}</p>
                </article>
              ))}
          </div>
        </div>
      </div>
    </section>
  )
}
