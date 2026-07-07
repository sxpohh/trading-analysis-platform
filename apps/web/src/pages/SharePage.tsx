import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { fetchShare } from '@/api/client'
import { BacktestMetrics, formatSignedPercent } from '@/components/BacktestMetrics'
import { ReportViewer } from '@/components/ReportViewer'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { humanizeError } from '@/utils/errors'
import type { SharePayload } from '@/types/api'

function ShareShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-background">
      <header className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b bg-background/90 px-4 py-3 backdrop-blur-md">
        <Badge variant="outline" className="font-normal">
          只读分享 · 仅供研究，不构成投资建议
        </Badge>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button variant="outline" size="sm" render={<Link to="/" />}>
            <ExternalLink />
            打开完整应用
          </Button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 md:px-8 md:py-8">{children}</main>
    </div>
  )
}

export function SharePage() {
  const { token } = useParams<{ token: string }>()
  const [payload, setPayload] = useState<SharePayload | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    fetchShare(token)
      .then(setPayload)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))
  }, [token])

  if (!token) return null

  if (error) {
    return (
      <ShareShell>
        <Card>
          <CardContent className="flex flex-col items-start gap-4 py-8">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" render={<Link to="/" />}>
              返回首页
            </Button>
          </CardContent>
        </Card>
      </ShareShell>
    )
  }

  if (!payload) {
    return (
      <ShareShell>
        <div className="space-y-3" aria-busy="true">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-full max-w-lg" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </ShareShell>
    )
  }

  return (
    <ShareShell>
      {payload.type === 'report' && payload.report && (
        <ReportViewer
          readOnly
          jobId={payload.resource_id}
          ticker={payload.ticker ?? '—'}
          report={payload.report}
          meta={payload.data?.meta}
          data={payload.data}
          tradeDate={payload.trade_date ?? payload.data?.meta?.date}
          onReset={() => undefined}
        />
      )}

      {payload.type === 'backtest' && payload.report && (
        <Card>
          <CardContent className="space-y-6 py-6">
            <div>
              <h1 className="font-serif text-2xl font-semibold">
                {payload.tickers?.join(', ')} · 回测分享
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {payload.start_date} → {payload.end_date} · {payload.frequency}
              </p>
            </div>
            <BacktestMetrics report={payload.report} />
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                    <th className="px-3 py-2 font-medium">日期</th>
                    <th className="px-3 py-2 font-medium">标的</th>
                    <th className="px-3 py-2 font-medium">信号</th>
                    <th className="px-3 py-2 font-medium">实现收益</th>
                  </tr>
                </thead>
                <tbody>
                  {(payload.report.trades ?? []).map((trade) => (
                    <tr key={`${trade.ticker}-${trade.decision_date}`} className="border-b last:border-0">
                      <td className="px-3 py-2">{trade.decision_date}</td>
                      <td className="px-3 py-2 font-mono">{trade.ticker}</td>
                      <td className="px-3 py-2">{trade.recommendation?.signal ?? '—'}</td>
                      <td className="px-3 py-2">{formatSignedPercent(trade.realised_return)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
    </ShareShell>
  )
}
