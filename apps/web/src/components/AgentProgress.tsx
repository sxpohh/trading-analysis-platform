import { useEffect, useRef } from 'react'
import type { AgentEvent } from '../types/api'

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
}

export function AgentProgress({ ticker, events, status, errorMessage, onBack }: AgentProgressProps) {
  const logRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' })
  }, [events])

  return (
    <section className="panel progress-panel">
      <header className="panel-header">
        <div>
          <p className="eyebrow">Agent Theater</p>
          <h2>{ticker} 分析进行中</h2>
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

      <div className="theater">
        <div className="theater-stage">
          <div className="pulse-ring" />
          <p className="stage-label">多智能体协作</p>
        </div>

        <div className="event-log" ref={logRef}>
          {events.length === 0 && (
            <p className="event-placeholder">等待智能体响应…</p>
          )}
          {events.map((ev, i) => (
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
    </section>
  )
}
