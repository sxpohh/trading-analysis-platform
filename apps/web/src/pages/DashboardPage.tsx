import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDashboard } from '@/api/client'
import { EthicsDisclaimer } from '@/components/EthicsDisclaimer'
import { Home } from '@/components/Home'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useLaunchAnalysis } from '@/hooks/useLaunchAnalysis'
import { useGsapReveal } from '@/hooks/useGsapReveal'
import { humanizeError } from '@/utils/errors'
import type { AnalysisPreset, DashboardResponse } from '@/types/api'

function verdictLabel(v: string | null | undefined): string {
  if (v === 'adopt') return '已采纳'
  if (v === 'doubt') return '存疑'
  if (v === 'ignore') return '已忽略'
  return '—'
}

function signalVariant(signal: string | null | undefined): 'default' | 'secondary' | 'destructive' | 'outline' {
  const s = (signal ?? 'hold').toLowerCase()
  if (s === 'buy') return 'default'
  if (s === 'sell') return 'destructive'
  return 'secondary'
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { launch, launching, ethicsOpen, confirmEthics, cancelEthics } = useLaunchAnalysis()
  const dashboardRef = useGsapReveal<HTMLDivElement>({ selector: '[data-reveal]', stagger: 0.09 })

  const reload = () =>
    fetchDashboard()
      .then(setData)
      .catch((err) => setError(humanizeError(err instanceof Error ? err.message : '加载失败')))

  useEffect(() => {
    reload()
    const t = setInterval(reload, 8000)
    return () => clearInterval(t)
  }, [])

  const handleStart = async (ticker: string, date: string, preset: AnalysisPreset) => {
    setError(null)
    try {
      await launch(ticker, date, preset)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '分析启动失败'
      setError(humanizeError(msg))
    }
  }

  return (
    <div className="space-y-8" ref={dashboardRef}>
      <header className="space-y-2" data-reveal>
        <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Morning Brief
        </p>
        <h1 className="font-serif text-3xl font-semibold tracking-tight">投研工作台</h1>
        <p className="max-w-2xl text-muted-foreground">
          进行中任务、最近结论与自选一览 — 三分钟内判断该不该动
        </p>
      </header>

      {error && (
        <div
          className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          role="alert"
          data-reveal
        >
          {error}
        </div>
      )}

      {data && data.active_jobs.length > 0 && (
        <section className="space-y-3" data-reveal>
          <h2 className="text-sm font-medium">进行中</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.active_jobs.map((j) => (
              <li key={j.id}>
                <Link to={`/run/${j.id}`}>
                  <Card className="transition-colors hover:bg-muted/40">
                    <CardContent className="flex items-center justify-between py-4">
                      <span className="font-mono text-sm font-medium">{j.ticker}</span>
                      <Badge variant="outline">{j.status}</Badge>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.recent_jobs.length > 0 && (
        <section className="space-y-3" data-reveal>
          <h2 className="text-sm font-medium">最近结论</h2>
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.recent_jobs.map((j) => (
              <li key={j.id}>
                <Link to={`/report/${j.id}`}>
                  <Card className="transition-colors hover:bg-muted/40">
                    <CardContent className="flex flex-wrap items-center gap-2 py-4">
                      <span className="font-mono text-sm font-medium">{j.ticker}</span>
                      {j.signal && (
                        <Badge variant={signalVariant(j.signal)}>{j.signal}</Badge>
                      )}
                      <span className="text-xs text-muted-foreground">{verdictLabel(j.verdict)}</span>
                    </CardContent>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.watchlist.length > 0 && (
        <section className="space-y-3" data-reveal>
          <h2 className="text-sm font-medium">自选快照</h2>
          <ul className="divide-y rounded-xl border bg-card/80">
            {data.watchlist.map((item) => (
              <li
                key={item.id}
                className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-medium">{item.ticker}</span>
                  {item.note && <span className="text-sm text-muted-foreground">{item.note}</span>}
                  {item.last_signal ? (
                    <Badge variant={signalVariant(item.last_signal)}>{item.last_signal}</Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">未分析</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {item.last_job_id && (
                    <Button variant="link" size="sm" render={<Link to={`/report/${item.last_job_id}`} />}>
                      上次报告
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={launching}
                    onClick={() => {
                      const d = new Date()
                      const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                      handleStart(item.ticker, date, 'standard')
                    }}
                  >
                    再分析
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-3" data-reveal>
        <h2 className="text-sm font-medium">发起分析</h2>
        <Home onStart={handleStart} loading={launching} watchlist={data?.watchlist ?? []} />
      </section>

      <EthicsDisclaimer open={ethicsOpen} onConfirm={confirmEthics} onCancel={cancelEthics} />
    </div>
  )
}
