import type { ReportInsights } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { diffHighlightClass } from '@/lib/signals'
import { cn } from '@/lib/utils'

type CompareThesisSectionProps = {
  leftDate: string
  rightDate: string
  left?: ReportInsights | null
  right?: ReportInsights | null
  diff: { thesis?: boolean; counterThesis?: boolean }
}

function ThesisBlock({
  label,
  text,
  highlight,
}: {
  label: string
  text?: string | null
  highlight?: boolean
}) {
  return (
    <div className={cn('space-y-1 rounded-lg p-2', diffHighlightClass(highlight))}>
      <p className="text-xs font-bold text-muted-foreground">{label}</p>
      <p className="text-sm leading-snug">{text?.trim() || '暂无'}</p>
    </div>
  )
}

export function CompareThesisSection({
  leftDate,
  rightDate,
  left,
  right,
  diff,
}: CompareThesisSectionProps) {
  if (!left && !right) return null

  return (
    <Card aria-label="论点对比">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">论点对比</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-lg bg-secondary p-4 shadow-[0_8px_8px_rgba(0,0,0,0.3)]">
            <h4 className="text-sm font-bold">{leftDate}</h4>
            <ThesisBlock label="主论点" text={left?.thesis} highlight={diff.thesis} />
            <ThesisBlock label="反方论点" text={left?.counter_thesis} highlight={diff.counterThesis} />
          </div>
          <div className="space-y-3 rounded-lg bg-secondary p-4 shadow-[0_8px_8px_rgba(0,0,0,0.3)]">
            <h4 className="text-sm font-bold">{rightDate}</h4>
            <ThesisBlock label="主论点" text={right?.thesis} highlight={diff.thesis} />
            <ThesisBlock label="反方论点" text={right?.counter_thesis} highlight={diff.counterThesis} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
