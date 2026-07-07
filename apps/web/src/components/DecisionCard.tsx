import type { TradeDecision } from '../types/api'

type DecisionCardProps = {
  decision: TradeDecision
  highlightDiff?: Partial<Record<keyof TradeDecision, boolean>>
  compact?: boolean
}

export function DecisionCard({ decision, highlightDiff, compact }: DecisionCardProps) {
  const signal = decision.signal ?? 'HOLD'
  const signalClass =
    signal === 'BUY' ? 'signal-buy' : signal === 'SELL' ? 'signal-sell' : 'signal-hold'
  const conf =
    decision.confidence != null ? `${Math.round(decision.confidence * 100)}%` : '—'

  const diff = (key: keyof TradeDecision) => (highlightDiff?.[key] ? ' diff-highlight' : '')

  return (
    <div className={`decision-card ${signalClass}${compact ? ' compact' : ''}`}>
      <div className="decision-signal">{signal}</div>
      <div className="decision-grid">
        <div className={diff('confidence')}>
          <span className="meta-label">置信度</span>
          <span className="meta-value">{conf}</span>
        </div>
        <div className={diff('size_fraction')}>
          <span className="meta-label">建议仓位</span>
          <span className="meta-value">
            {decision.size_fraction != null
              ? `${Math.round(decision.size_fraction * 100)}%`
              : '—'}
          </span>
        </div>
        <div className={diff('target_price')}>
          <span className="meta-label">目标价</span>
          <span className="meta-value">{decision.target_price ?? '—'}</span>
        </div>
        <div className={diff('stop_loss')}>
          <span className="meta-label">止损</span>
          <span className="meta-value">{decision.stop_loss ?? '—'}</span>
        </div>
      </div>
      {decision.rationale && (
        <p className={`decision-rationale${diff('rationale')}`}>{decision.rationale}</p>
      )}
    </div>
  )
}
