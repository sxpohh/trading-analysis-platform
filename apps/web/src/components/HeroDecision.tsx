import type { TradeDecision } from '../types/api'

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
  const signalClass =
    signal === 'BUY' ? 'signal-buy' : signal === 'SELL' ? 'signal-sell' : 'signal-hold'
  const conf =
    decision.confidence != null ? `${Math.round(decision.confidence * 100)}%` : '—'

  return (
    <section className={`hero-decision ${signalClass}`} aria-label="决策摘要">
      <div className="hero-decision-top">
        <span className="hero-signal">{signal}</span>
        <span
          className="hero-confidence confidence-tip"
          title={confidenceExplanation ?? undefined}
          tabIndex={confidenceExplanation ? 0 : undefined}
        >
          置信度 {conf}
          {confidenceExplanation && <span className="confidence-tip-icon" aria-hidden="true">?</span>}
        </span>
      </div>
      {(thesis || decision.rationale) && (
        <p className="hero-thesis">{thesis || decision.rationale}</p>
      )}
      {counterThesis && (
        <div className="hero-counter">
          <span className="hero-counter-label">主要反方</span>
          <p>{counterThesis}</p>
        </div>
      )}
      <div className="hero-metrics">
        {decision.target_price != null && (
          <span>目标 {decision.target_price}</span>
        )}
        {decision.stop_loss != null && <span>止损 {decision.stop_loss}</span>}
        {decision.size_fraction != null && (
          <span>仓位 {Math.round(decision.size_fraction * 100)}%</span>
        )}
      </div>
    </section>
  )
}
