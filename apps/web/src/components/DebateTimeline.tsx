import type { ReportSection } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { buildDebateExportBubbles, hasDebateExportContent } from '@/utils/debateExport'

type DebateTimelineProps = {
  investment?: ReportSection
  risk?: ReportSection
}

function DebateBubble({ role, text }: { role: string; text: string }) {
  return (
    <Card size="sm" className="bg-card hover:bg-popover">
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-bold">{role}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-snug text-muted-foreground">{text}</p>
      </CardContent>
    </Card>
  )
}

export function DebateTimeline({ investment, risk }: DebateTimelineProps) {
  const { investment: investmentBubbles, risk: riskBubbles } = buildDebateExportBubbles(
    investment,
    risk,
  )

  if (!hasDebateExportContent(investment, risk)) {
    return <p className="text-sm text-muted-foreground">暂无结构化辩论记录</p>
  }

  return (
    <section className="space-y-4" aria-label="辩论时间线">
      {investmentBubbles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold">多空辩论</h3>
          <div className="grid gap-3">
            {investmentBubbles.map((bubble, index) => (
              <DebateBubble
                key={`investment-${bubble.role}-${index}`}
                role={bubble.role}
                text={bubble.text}
              />
            ))}
          </div>
        </div>
      )}
      {riskBubbles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold">风控辩论</h3>
          <div className="grid gap-3">
            {riskBubbles.map((bubble, index) => (
              <DebateBubble
                key={`risk-${bubble.role}-${index}`}
                role={bubble.role}
                text={bubble.text}
              />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
