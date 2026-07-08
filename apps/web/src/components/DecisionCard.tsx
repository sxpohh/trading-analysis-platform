import type { TradeDecision } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { diffHighlightClass, signalAccentClass, signalVariant } from '@/lib/signals'
import { formatPrice } from '@/lib/format'
import { cn } from '@/lib/utils'

type DecisionCardProps = {
  decision: TradeDecision
  highlightDiff?: Partial<Record<keyof TradeDecision, boolean>>
  compact?: boolean
}

export function DecisionCard({ decision, highlightDiff, compact }: DecisionCardProps) {
  const signal = decision.signal ?? 'HOLD'
  const conf =
    decision.confidence != null ? `${Math.round(decision.confidence * 100)}%` : '—'

  const diff = (key: keyof TradeDecision) => diffHighlightClass(highlightDiff?.[key])

  return (
    <Card size={compact ? 'sm' : 'default'} className={signalAccentClass(signal)}>
      <CardContent className={cn('space-y-3', compact ? 'py-3' : 'py-4')}>
        <Badge variant={signalVariant(signal)}>{signal}</Badge>

        <div className="grid grid-cols-2 gap-3 text-sm">
          <div className={cn('space-y-0.5', diff('confidence'))}>
            <p className="text-xs text-muted-foreground">置信度</p>
            <p className="font-bold">{conf}</p>
          </div>
          <div className={cn('space-y-0.5', diff('size_fraction'))}>
            <p className="text-xs text-muted-foreground">建议仓位</p>
            <p className="font-bold">
              {decision.size_fraction != null
                ? `${Math.round(decision.size_fraction * 100)}%`
                : '—'}
            </p>
          </div>
          <div className={cn('space-y-0.5', diff('target_price'))}>
            <p className="text-xs text-muted-foreground">目标价</p>
            <p className="font-bold">{formatPrice(decision.target_price)}</p>
          </div>
          <div className={cn('space-y-0.5', diff('stop_loss'))}>
            <p className="text-xs text-muted-foreground">止损</p>
            <p className="font-bold">{formatPrice(decision.stop_loss)}</p>
          </div>
        </div>

        {decision.rationale && (
          <p className={cn('text-sm leading-snug text-muted-foreground', diff('rationale'))}>
            {decision.rationale}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
