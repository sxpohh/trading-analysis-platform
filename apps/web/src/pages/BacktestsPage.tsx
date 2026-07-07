import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { createBacktest, fetchBacktest, fetchBacktests } from '@/api/client'
import { BacktestMetrics, formatSignedPercent } from '@/components/BacktestMetrics'
import { ShareLinkButton } from '@/components/ShareLinkButton'
import { DEFAULT_TICKER } from '@/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { humanizeError } from '@/utils/errors'
import { cn } from '@/lib/utils'
import type { BacktestDetail, BacktestListItem } from '@/types/api'

function statusLabel(status: string): string {
  const map: Record<string, string> = {
    pending: '准备中',
    running: '运行中',
    completed: '已完成',
    failed: '失败',
  }
  return map[status] ?? status
}

function defaultEndDate(): string {
  return new Date().toISOString().slice(0, 10)
}

function defaultStartDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 28)
  return d.toISOString().slice(0, 10)
}

export function BacktestsPage() {
  const { backtestId } = useParams<{ backtestId?: string }>()
  const navigate = useNavigate()
  const [items, setItems] = useState<BacktestListItem[]>([])
  const [detail, setDetail] = useState<BacktestDetail | null>(null)
  const [ticker, setTicker] = useState(DEFAULT_TICKER)
  const [startDate, setStartDate] = useState(defaultStartDate)
  const [endDate, setEndDate] = useState(defaultEndDate)
  const [dryRun, setDryRun] = useState(true)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const reloadList = () =>
    fetchBacktests()
      .then((res) => setItems(res.backtests))
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useEffect(() => {
    reloadList()
    const timer = setInterval(reloadList, 5000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!backtestId) {
      setDetail(null)
      return
    }
    fetchBacktest(backtestId)
      .then(setDetail)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载详情失败')))
  }, [backtestId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const created = await createBacktest({
        tickers: [ticker.trim().toUpperCase()],
        start_date: startDate,
        end_date: endDate,
        frequency: 'weekly',
        dry_run: dryRun,
      })
      await reloadList()
      navigate(`/backtests/${created.id}`)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '启动回测失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,22rem)_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>策略回测</CardTitle>
          <CardDescription>复用 TradingAgents harness · 默认演示模式不消耗 API</CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="backtest-ticker">标的</Label>
              <Input
                id="backtest-ticker"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="backtest-start">开始日期</Label>
                <Input
                  id="backtest-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="backtest-end">结束日期</Label>
                <Input
                  id="backtest-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox checked={dryRun} onCheckedChange={(v) => setDryRun(v === true)} />
              <span>演示模式（dry run，推荐）</span>
            </label>
            <Button type="submit" disabled={loading} className="w-full">
              {loading ? '提交中…' : '开始回测'}
            </Button>
          </form>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="space-y-2">
            <h3 className="text-sm font-medium">历史回测</h3>
            <ul className="space-y-1">
              {items.length === 0 && (
                <li className="text-sm text-muted-foreground">暂无回测记录</li>
              )}
              {items.map((item) => (
                <li key={item.id}>
                  <Link
                    to={`/backtests/${item.id}`}
                    className={cn(
                      'flex flex-col gap-1 rounded-lg border px-3 py-2 text-sm transition-colors hover:bg-muted/50',
                      backtestId === item.id && 'border-primary bg-primary/5',
                    )}
                  >
                    <span className="font-mono font-medium">{item.tickers.join(', ')}</span>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>
                        {item.start_date} → {item.end_date}
                      </span>
                      <Badge variant="outline">{statusLabel(item.status)}</Badge>
                      {item.summary?.total_return != null && (
                        <span>{formatSignedPercent(item.summary.total_return)}</span>
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </CardContent>
      </Card>

      <Card className="min-h-[20rem]">
        <CardContent className="py-6">
          {!backtestId && (
            <p className="text-sm text-muted-foreground">选择左侧回测记录查看详情</p>
          )}
          {backtestId && !detail && (
            <p className="text-sm text-muted-foreground">加载详情…</p>
          )}
          {detail && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-semibold">
                    {detail.tickers.join(', ')} 回测报告
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {detail.start_date} → {detail.end_date} · {detail.frequency} ·{' '}
                    {detail.dry_run ? '演示' : '真实 LLM'}
                    {detail.duration_sec != null ? ` · ${detail.duration_sec}s` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{statusLabel(detail.status)}</Badge>
                  {detail.status === 'completed' && (
                    <ShareLinkButton resourceType="backtest" resourceId={detail.id} />
                  )}
                </div>
              </div>

              {detail.error && <p className="text-sm text-destructive">{detail.error}</p>}

              {detail.report && (
                <>
                  <BacktestMetrics report={detail.report} />
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/40 text-left text-muted-foreground">
                          <th className="px-3 py-2 font-medium">日期</th>
                          <th className="px-3 py-2 font-medium">标的</th>
                          <th className="px-3 py-2 font-medium">信号</th>
                          <th className="px-3 py-2 font-medium">实现收益</th>
                          <th className="px-3 py-2 font-medium">备注</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(detail.report.trades ?? []).map((trade) => (
                          <tr key={`${trade.ticker}-${trade.decision_date}`} className="border-b last:border-0">
                            <td className="px-3 py-2">{trade.decision_date}</td>
                            <td className="px-3 py-2 font-mono">{trade.ticker}</td>
                            <td className="px-3 py-2">{trade.recommendation?.signal ?? '—'}</td>
                            <td className="px-3 py-2">{formatSignedPercent(trade.realised_return)}</td>
                            <td className="px-3 py-2 text-muted-foreground">{trade.notes || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {detail.status === 'running' && (
                <p className="text-sm text-muted-foreground">回测运行中，页面将自动刷新…</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
