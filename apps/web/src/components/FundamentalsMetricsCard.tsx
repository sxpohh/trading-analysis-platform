import type { FundamentalsMetric } from '../types/api'

type FundamentalsMetricsCardProps = {
  metrics: FundamentalsMetric[]
}

export function FundamentalsMetricsCard({ metrics }: FundamentalsMetricsCardProps) {
  if (metrics.length === 0) return null

  return (
    <section className="fundamentals-metrics" aria-label="核心指标">
      <h3 className="section-title">核心指标</h3>
      <div className="fundamentals-metrics-grid">
        {metrics.map((m) => (
          <div
            key={m.key}
            className={`fundamentals-metric${m.available ? '' : ' metric-missing'}`}
          >
            <span className="fundamentals-metric-label">{m.label}</span>
            <span className="fundamentals-metric-value">
              {m.available && m.value ? m.value : '暂无'}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
