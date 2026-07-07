import { HelpCircle } from 'lucide-react'
import type { TradeDecision } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { signalAccentClass, signalVariant } from '@/lib/signals'
import { cn } from '@/lib/utils'

type HeroDecisionProps = {
  decision: TradeDecision
  thesis?: string | null
  counterThesis?: string | null
  confidenceExplanation?: string | null
}

export function HeroDecision({
  decision,
  thesis,
  counterThesis,
  confidenceExplanation,
}: HeroDecisionProps) {
  const signal = decision.signal ?? 'HOLD'
  const conf =
    decision.confidence != null ? `${Math.round(decision.confidence * 100)}%` : '—'

  return (
    <Card
      className={cn('border-l-4 border-border/60 bg-card/90', signalAccentClass(signal))}
      aria-label="决策摘要"
    >
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
        <Badge variant={signalVariant(signal)} className="text-base font-semibold px-3 py-1">
          {signal}
        </Badge>
        {confidenceExplanation ? (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                >
                  置信度 {conf}
                  <HelpCircle className="size-3.5" />
                </button>
              }
            />
            <TooltipContent className="max-w-xs">{confidenceExplanation}</TooltipContent>
          </Tooltip>
        ) : (
          <span className="text-xs text-muted-foreground">置信度 {conf}</span>
        )}
      </CardHeader>

      <CardContent className="space-y-3">
        {(thesis || decision.rationale) && (
          <p className="font-serif text-sm leading-relaxed">{thesis || decision.rationale}</p>
        )}
        {counterThesis && (
          <div className="rounded-lg border border-border/60 bg-muted/30 px-3 py-2">
            <p className="text-xs font-medium text-muted-foreground">主要反方</p>
            <p className="mt-1 text-sm leading-relaxed">{counterThesis}</p>
          </div>
        )}
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {decision.target_price != null && <span>目标 {decision.target_price}</span>}
          {decision.stop_loss != null && <span>止损 {decision.stop_loss}</span>}
          {decision.size_fraction != null && (
            <span>仓位 {Math.round(decision.size_fraction * 100)}%</span>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
