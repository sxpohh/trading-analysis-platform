import type { CorrelationResult } from '@/types/vibe'

type Props = {
  result: CorrelationResult
}

function cellColor(value: number): string {
  if (!Number.isFinite(value)) return 'bg-muted'
  if (value >= 0.7) return 'bg-emerald-500/80 text-white'
  if (value >= 0.3) return 'bg-emerald-500/35'
  if (value > -0.3) return 'bg-muted'
  if (value > -0.7) return 'bg-rose-500/35'
  return 'bg-rose-500/80 text-white'
}

export function CorrelationHeatmap({ result }: Props) {
  const { labels, matrix } = result
  if (!labels.length || !matrix.length) return null

  return (
    <div className="overflow-x-auto rounded-xl border border-border/60">
      <table className="w-full min-w-[320px] border-collapse text-xs">
        <thead>
          <tr>
            <th className="sticky left-0 bg-card p-2 text-left font-medium" />
            {labels.map((label) => (
              <th key={label} className="p-2 text-center font-medium">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {labels.map((rowLabel, i) => (
            <tr key={rowLabel}>
              <th className="sticky left-0 bg-card p-2 text-left font-medium">{rowLabel}</th>
              {labels.map((_, j) => {
                const v = matrix[i]?.[j]
                return (
                  <td key={`${i}-${j}`} className="p-1">
                    <div
                      className={`rounded px-2 py-1.5 text-center font-mono ${cellColor(v)}`}
                      title={Number.isFinite(v) ? v.toFixed(4) : undefined}
                    >
                      {Number.isFinite(v) ? v.toFixed(2) : '—'}
                    </div>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
