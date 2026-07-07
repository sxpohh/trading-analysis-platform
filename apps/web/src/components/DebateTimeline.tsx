import type { ReportSection } from '../types/api'
import { buildDebateExportBubbles, hasDebateExportContent } from '../utils/debateExport'

type DebateTimelineProps = {
  investment?: ReportSection
  risk?: ReportSection
}

export function DebateTimeline({ investment, risk }: DebateTimelineProps) {
  const { investment: investmentBubbles, risk: riskBubbles } = buildDebateExportBubbles(
    investment,
    risk,
  )

  if (!hasDebateExportContent(investment, risk)) {
    return <p className="empty">暂无结构化辩论记录</p>
  }

  const bubbleClass = (role: string) => {
    if (role.includes('Bull')) return 'bull'
    if (role.includes('Bear')) return 'bear'
    if (role === '研究经理') return 'judge'
    return 'risk'
  }

  return (
    <section className="debate-timeline" aria-label="辩论时间线">
      {investmentBubbles.length > 0 && <h3 className="section-title">多空辩论</h3>}
      {investmentBubbles.map((bubble) => (
        <article key={bubble.role} className={`debate-bubble ${bubbleClass(bubble.role)}`}>
          <span className="debate-role">{bubble.role}</span>
          <p>{bubble.text}</p>
        </article>
      ))}
      {riskBubbles.length > 0 && (
        <>
          <h3 className="section-title">风控辩论</h3>
          {riskBubbles.map((bubble) => (
            <article key={bubble.role} className={`debate-bubble ${bubbleClass(bubble.role)}`}>
              <span className="debate-role">{bubble.role}</span>
              <p>{bubble.text}</p>
            </article>
          ))}
        </>
      )}
    </section>
  )
}
