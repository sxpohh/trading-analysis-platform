import type { MetricDiffRow } from '@/utils/compareDiff'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type CompareMetricsSectionProps = {
  rows: MetricDiffRow[]
}

export function CompareMetricsSection({ rows }: CompareMetricsSectionProps) {
  const hasAny = rows.some((r) => r.leftAvailable || r.rightAvailable)
  if (!hasAny) return null

  return (
    <Card aria-label="关键指标对比">
      <CardHeader className="pb-3">
        <CardTitle className="text-sm">关键指标对比</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="spotify-panel overflow-x-auto">
          <table className="spotify-table w-full text-sm">
            <thead>
              <tr>
                <th scope="col">指标</th>
                <th scope="col">左侧</th>
                <th scope="col">右侧</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.key}
                  className={cn(row.changed && 'bg-[#282828]')}
                >
                  <th scope="row">{row.label}</th>
                  <td
                    className={cn(
                      'px-3 py-2',
                      row.changed && 'font-bold text-white',
                    )}
                  >
                    {row.leftValue}
                  </td>
                  <td
                    className={cn(
                      'px-3 py-2',
                      row.changed && 'font-bold text-white',
                    )}
                  >
                    {row.rightValue}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
