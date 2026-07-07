import type { ReportMeta } from '@/types/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

type CostPanelProps = {
  meta?: ReportMeta | null
}

export function CostPanel({ meta }: CostPanelProps) {
  if (!meta) return null

  const usage = meta.usage
  const duration = meta.duration_sec

  if (duration == null && !usage) return null

  return (
    <Card size="sm" className="border-border/60">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">成本 / 耗时</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3 text-sm">
          {duration != null && (
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">分析耗时</p>
              <p className="font-medium">
                {duration < 60
                  ? `${Math.round(duration)} 秒`
                  : `${Math.floor(duration / 60)} 分 ${Math.round(duration % 60)} 秒`}
              </p>
            </div>
          )}
          {usage?.estimated_tokens != null && (
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">估算 Token</p>
              <p className="font-medium">{usage.estimated_tokens.toLocaleString()}</p>
            </div>
          )}
          {usage?.estimated_cost_cny != null && (
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">估算费用</p>
              <p className="font-medium">¥ {usage.estimated_cost_cny}</p>
            </div>
          )}
          {meta.provider && (
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">Provider</p>
              <p className="font-medium">{meta.provider}</p>
            </div>
          )}
        </div>
        {usage?.cost_note && (
          <>
            <Separator />
            <p className="text-xs text-muted-foreground">{usage.cost_note}</p>
          </>
        )}
      </CardContent>
    </Card>
  )
}
