import type { BacktestReport } from '../types/api'

export function formatMetric(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  return value.toFixed(digits)
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value == null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function formatSignedPercent(value: number | null | undefined, digits = 2): string {
  if (value == null || Number.isNaN(value)) return '—'
  const pct = value * 100
  return `${pct >= 0 ? '+' : ''}${pct.toFixed(digits)}%`
}

type BacktestMetricsProps = {
  report: BacktestReport
}

export function BacktestMetrics({ report }: BacktestMetricsProps) {
  return (
    <div className="backtest-metrics">
      <div className="backtest-metric">
        <span className="meta-label">Sharpe</span>
        <span className="meta-value">{formatMetric(report.sharpe, 3)}</span>
      </div>
      <div className="backtest-metric">
        <span className="meta-label">命中率</span>
        <span className="meta-value">{formatPercent(report.hit_rate)}</span>
      </div>
      <div className="backtest-metric">
        <span className="meta-label">总收益</span>
        <span className="meta-value">{formatSignedPercent(report.total_return)}</span>
      </div>
      <div className="backtest-metric">
        <span className="meta-label">期望收益</span>
        <span className="meta-value">{formatSignedPercent(report.expectancy)}</span>
      </div>
      <div className="backtest-metric">
        <span className="meta-label">最大回撤</span>
        <span className="meta-value">{formatSignedPercent(report.worst_drawdown)}</span>
      </div>
      <div className="backtest-metric">
        <span className="meta-label">B/S/H</span>
        <span className="meta-value">
          {report.n_buy ?? 0}/{report.n_sell ?? 0}/{report.n_hold ?? 0}
        </span>
      </div>
    </div>
  )
}
