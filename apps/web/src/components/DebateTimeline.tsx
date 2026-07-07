import type { ReportSection } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { buildDebateExportBubbles, hasDebateExportContent } from '@/utils/debateExport'
import { cn } from '@/lib/utils'

type DebateTimelineProps = {
  investment?: ReportSection
  risk?: ReportSection
}

const ROLE_STYLES: Record<string, string> = {
  bull: 'border-l-amber-500 bg-amber-500/5',
  bear: 'border-l-rose-500 bg-rose-500/5',
  judge: 'border-l-violet-500 bg-violet-500/5',
  risk: 'border-l-cyan-500 bg-cyan-500/5',
}

function bubbleClass(role: string): string {
  if (role.includes('Bull')) return ROLE_STYLES.bull
  if (role.includes('Bear')) return ROLE_STYLES.bear
  if (role === '研究经理') return ROLE_STYLES.judge
  return ROLE_STYLES.risk
}

function DebateBubble({ role, text }: { role: string; text: string }) {
  return (
    <Card size="sm" className={cn('border-l-4', bubbleClass(role))}>
      <CardHeader className="pb-1">
        <CardTitle className="text-xs font-medium">{role}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed">{text}</p>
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
          <h3 className="text-sm font-medium">多空辩论</h3>
          <div className="grid gap-3">
            {investmentBubbles.map((bubble) => (
              <DebateBubble key={bubble.role} role={bubble.role} text={bubble.text} />
            ))}
          </div>
        </div>
      )}
      {riskBubbles.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-medium">风控辩论</h3>
          <div className="grid gap-3">
            {riskBubbles.map((bubble) => (
              <DebateBubble key={bubble.role} role={bubble.role} text={bubble.text} />
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
