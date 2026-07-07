import type { ReportSection } from '../types/api'

type DebateTimelineProps = {
  investment?: ReportSection
  risk?: ReportSection
}

function clip(text: string | undefined, max = 280): string | null {
  if (!text?.trim()) return null
  const t = text.trim()
  return t.length > max ? `${t.slice(0, max)}…` : t
}

export function DebateTimeline({ investment, risk }: DebateTimelineProps) {
  const bull = clip(investment?.bull)
  const bear = clip(investment?.bear)
  const judge = clip(investment?.judge)

  if (!bull && !bear && !judge && !risk?.history) {
    return <p className="empty">暂无结构化辩论记录</p>
  }

  return (
    <section className="debate-timeline" aria-label="辩论时间线">
      <h3 className="section-title">多空辩论</h3>
      {bull && (
        <article className="debate-bubble bull">
          <span className="debate-role">多方 Bull</span>
          <p>{bull}</p>
        </article>
      )}
      {bear && (
        <article className="debate-bubble bear">
          <span className="debate-role">空方 Bear</span>
          <p>{bear}</p>
        </article>
      )}
      {judge && (
        <article className="debate-bubble judge">
          <span className="debate-role">研究经理</span>
          <p>{judge}</p>
        </article>
      )}
      {risk?.history && (
        <>
          <h3 className="section-title">风控辩论</h3>
          <article className="debate-bubble risk">
            <span className="debate-role">风控合议</span>
            <p>{clip(risk.history, 400)}</p>
          </article>
        </>
      )}
    </section>
  )
}
