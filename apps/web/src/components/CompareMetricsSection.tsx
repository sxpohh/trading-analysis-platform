import type { MetricDiffRow } from '../utils/compareDiff'

type CompareMetricsSectionProps = {
  rows: MetricDiffRow[]
}

export function CompareMetricsSection({ rows }: CompareMetricsSectionProps) {
  const hasAny = rows.some((r) => r.leftAvailable || r.rightAvailable)
  if (!hasAny) return null

  return (
    <section className="compare-metrics-section" aria-label="关键指标对比">
      <h3 className="section-title">关键指标对比</h3>
      <div className="compare-metrics-table-wrap">
        <table className="compare-metrics-table">
          <thead>
            <tr>
              <th scope="col">指标</th>
              <th scope="col">左侧</th>
              <th scope="col">右侧</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className={row.changed ? 'metric-changed' : undefined}>
                <th scope="row">{row.label}</th>
                <td className={row.changed ? 'diff-highlight' : undefined}>{row.leftValue}</td>
                <td className={row.changed ? 'diff-highlight' : undefined}>{row.rightValue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
