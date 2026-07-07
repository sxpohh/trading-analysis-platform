import type { ReportInsights } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { diffHighlightClass } from '@/lib/signals'
import { cn } from '@/lib/utils'

type CompareThesisSectionProps = {
  leftDate: string
  rightDate: string
  left?: ReportInsights | null
  right?: ReportInsights | null
  diff: { thesis: boolean; counterThesis: boolean }
}

function ThesisBlock({
  label,
  text,
  highlight,
}: {
  label: string
  text?: string | null
  highlight: boolean
}) {
  return (
    <div className={cn('space-y-1 rounded-lg p-2', diffHighlightClass(highlight))}>
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="text-sm leading-relaxed">{text?.trim() || '暂无'}</p>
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
  const hasContent =
    left?.thesis || left?.counter_thesis || right?.thesis || right?.counter_thesis
  if (!hasContent) return null

  return (
    <Card aria-label="投资论点对比">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">论点对比</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">{leftDate}</h4>
            <ThesisBlock label="核心论点" text={left?.thesis} highlight={diff.thesis} />
            <ThesisBlock
              label="主要反方"
              text={left?.counter_thesis}
              highlight={diff.counterThesis}
            />
          </div>
          <div className="space-y-3 rounded-lg border p-4">
            <h4 className="text-sm font-medium">{rightDate}</h4>
            <ThesisBlock label="核心论点" text={right?.thesis} highlight={diff.thesis} />
            <ThesisBlock
              label="主要反方"
              text={right?.counter_thesis}
              highlight={diff.counterThesis}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
