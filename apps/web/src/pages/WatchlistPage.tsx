import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  addToWatchlist,
  fetchWatchlist,
  removeFromWatchlist,
  startAnalysis,
  startBatchAnalysis,
} from '@/api/client'
import { EthicsDisclaimer } from '@/components/EthicsDisclaimer'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useLaunchAnalysis } from '@/hooks/useLaunchAnalysis'
import { getStoredPreset } from '@/lib/analysis-preset'
import { jobHref } from '@/lib/job-routes'
import { todayLocal } from '@/utils/date'
import type { WatchlistItem } from '@/types/api'

export function WatchlistPage() {
  const navigate = useNavigate()
  const { runGated, launching, ethicsOpen, confirmEthics, cancelEthics } = useLaunchAnalysis()
  const [items, setItems] = useState<WatchlistItem[]>([])
  const [selected, setSelected] = useState<string[]>([])
  const [ticker, setTicker] = useState('')
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  const reload = () =>
    fetchWatchlist()
      .then((res) => setItems(res.items))
      .catch((err) => setError(err instanceof Error ? err.message : '加载失败'))

  useEffect(() => {
    reload().finally(() => setLoading(false))
  }, [])

  const toggleSelect = (symbol: string) => {
    setSelected((prev) =>
      prev.includes(symbol) ? prev.filter((s) => s !== symbol) : [...prev, symbol],
    )
  }

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    setError(null)
    try {
      await addToWatchlist(ticker.trim(), note.trim())
      setTicker('')
      setNote('')
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '添加失败')
    }
  }

  const handleRemove = async (symbol: string) => {
    setBusy(symbol)
    try {
      await removeFromWatchlist(symbol)
      setSelected((prev) => prev.filter((s) => s !== symbol))
      await reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : '删除失败')
    } finally {
      setBusy(null)
    }
  }

  const handleAnalyze = async (symbol: string) => {
    setBusy(symbol)
    setError(null)
    try {
      await runGated(async () => {
        const res = await startAnalysis(symbol, todayLocal(), getStoredPreset())
        navigate(`/run/${res.job_id}`, { state: { ticker: symbol, date: todayLocal() } })
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '启动分析失败')
    } finally {
      setBusy(null)
    }
  }

  const handleBatchAnalyze = async () => {
    if (selected.length === 0) return
    setBusy('batch')
    setError(null)
    try {
      await runGated(async () => {
        const res = await startBatchAnalysis(selected, todayLocal(), getStoredPreset())
        const count = res.jobs.length
        if (count > 1) {
          toast.success(`已排队 ${count} 个分析任务`)
          navigate('/queue')
        } else if (res.jobs[0]) {
          const first = res.jobs[0]
          navigate(`/run/${first.job_id}`, {
            state: { ticker: first.ticker, date: todayLocal() },
          })
        } else {
          navigate('/queue')
        }
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : '批量分析启动失败')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-4">
          <div>
            <CardTitle>自选股</CardTitle>
            <CardDescription>勾选多只标的可批量排队分析</CardDescription>
          </div>
          <Button
            disabled={selected.length === 0 || busy === 'batch' || launching}
            onClick={handleBatchAnalyze}
          >
            批量分析 ({selected.length})
          </Button>
        </CardHeader>

        <CardContent className="space-y-6">
          <form
            className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
            onSubmit={handleAdd}
          >
            <div className="space-y-2">
              <Label htmlFor="watchlist-ticker">股票代码</Label>
              <Input
                id="watchlist-ticker"
                type="text"
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                placeholder="000021.SZ"
                autoComplete="off"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="watchlist-note">备注（可选）</Label>
              <Input
                id="watchlist-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="深科技"
              />
            </div>
            <Button type="submit">添加</Button>
          </form>

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {loading && <p className="text-sm text-muted-foreground">加载中…</p>}

          {!loading && items.length === 0 && (
            <p className="text-sm text-muted-foreground">
              还没有自选股，在上方添加或从报告页「加入自选」。
            </p>
          )}

          {!loading && items.length > 0 && (
            <ul className="flex flex-col gap-1">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="spotify-list-item flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <label className="flex cursor-pointer items-center gap-3">
                    <Checkbox
                      checked={selected.includes(item.ticker)}
                      onCheckedChange={() => toggleSelect(item.ticker)}
                    />
                    <span className="font-mono text-sm font-bold">{item.ticker}</span>
                    {item.note && (
                      <span className="text-sm text-muted-foreground">{item.note}</span>
                    )}
                  </label>
                  <div className="flex items-center gap-2 pl-7 sm:pl-0">
                    {item.last_job_id && (
                      <Button
                        variant="link"
                        size="sm"
                        className="h-auto px-1"
                        render={
                          <Link
                            to={jobHref({
                              id: item.last_job_id,
                              status: item.last_job_status ?? 'completed',
                            })}
                          />
                        }
                      >
                        {item.last_job_status === 'failed' ? '查看原因' : '上次报告'}
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === item.ticker}
                      onClick={() => handleAnalyze(item.ticker)}
                    >
                      分析
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      disabled={busy === item.ticker}
                      onClick={() => handleRemove(item.ticker)}
                    >
                      删除
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <EthicsDisclaimer open={ethicsOpen} onConfirm={confirmEthics} onCancel={cancelEthics} />
    </div>
  )
}
