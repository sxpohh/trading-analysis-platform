import type { ReportMeta } from '../types/api'

type CostPanelProps = {
  meta?: ReportMeta | null
}

export function CostPanel({ meta }: CostPanelProps) {
  if (!meta) return null

  const usage = meta.usage
  const duration = meta.duration_sec

  if (duration == null && !usage) return null

  return (
    <section className="cost-panel" aria-label="成本与耗时">
      <h3 className="cost-panel-title">成本 / 耗时</h3>
      <div className="cost-grid">
        {duration != null && (
          <div className="meta-item">
            <span className="meta-label">分析耗时</span>
            <span className="meta-value">
              {duration < 60 ? `${Math.round(duration)} 秒` : `${Math.floor(duration / 60)} 分 ${Math.round(duration % 60)} 秒`}
            </span>
          </div>
        )}
        {usage?.estimated_tokens != null && (
          <div className="meta-item">
            <span className="meta-label">估算 Token</span>
            <span className="meta-value">{usage.estimated_tokens.toLocaleString()}</span>
          </div>
        )}
        {usage?.estimated_cost_cny != null && (
          <div className="meta-item">
            <span className="meta-label">估算费用</span>
            <span className="meta-value">¥ {usage.estimated_cost_cny}</span>
          </div>
        )}
        {meta.provider && (
          <div className="meta-item">
            <span className="meta-label">Provider</span>
            <span className="meta-value">{meta.provider}</span>
          </div>
        )}
      </div>
      {usage?.cost_note && <p className="cost-note">{usage.cost_note}</p>}
    </section>
  )
}
