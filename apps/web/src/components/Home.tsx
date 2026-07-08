import { useEffect, useState } from 'react'
import { DEFAULT_TICKER, TICKER_HINT } from '@/constants'
import type { AnalysisPreset, WatchlistItem } from '@/types/api'
import { getStoredPreset, storePreset } from '@/lib/analysis-preset'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'
import { todayLocal } from '@/utils/date'

const PRESETS: { id: AnalysisPreset; label: string; hint: string }[] = [
  { id: 'quick', label: '快速', hint: '跳过辩论轮次，使用轻量模型，约 3–8 分钟' },
  { id: 'standard', label: '标准', hint: '完整流程，约 8–15 分钟' },
  { id: 'deep', label: '深度', hint: '多轮辩论与深度推理，约 15–30 分钟' },
]

type HomeProps = {
  onStart: (ticker: string, date: string, preset: AnalysisPreset) => void
  loading?: boolean
  watchlist?: WatchlistItem[]
  initialTicker?: string
}

export function Home({ onStart, loading, watchlist = [], initialTicker }: HomeProps) {
  const [ticker, setTicker] = useState(initialTicker?.trim().toUpperCase() || DEFAULT_TICKER)
  const [date, setDate] = useState(todayLocal)
  const [preset, setPreset] = useState<AnalysisPreset>(() => getStoredPreset())

  useEffect(() => {
    if (initialTicker?.trim()) {
      setTicker(initialTicker.trim().toUpperCase())
    }
  }, [initialTicker])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    storePreset(preset)
    onStart(ticker.trim().toUpperCase(), date, preset)
  }

  return (
    <Card className="bg-card">
      <CardHeader>
        <p className="spotify-label text-muted-foreground">多智能体投研</p>
        <CardTitle className="text-lg">智能投研分析</CardTitle>
        <CardDescription className="text-[0.875rem]">
          输入代码，获取结构化研报与决策摘要。
        </CardDescription>
        <div className="flex flex-wrap gap-2 pt-1">
          {['10 位分析师', 'A 股 · 港股 · 美股', '结构化报告'].map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-5">
        {watchlist.length > 0 && (
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              自选股
            </Label>
            <div className="flex flex-wrap gap-2">
              {watchlist.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="pill"
                  size="sm"
                  onClick={() => setTicker(item.ticker)}
                >
                  {item.ticker}
                  {item.note ? ` · ${item.note}` : ''}
                </Button>
              ))}
            </div>
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="ticker" className="text-xs font-bold text-foreground">
                股票代码
              </Label>
              <Input
                id="ticker"
                type="text"
                placeholder={TICKER_HINT}
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">.SS / .SZ / .HK 或美股 ticker</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trade-date" className="text-xs font-bold text-foreground">
                分析日期
              </Label>
              <Input
                id="trade-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-full"
              />
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              分析预设
            </legend>
            <RadioGroup
              value={preset}
              onValueChange={(v) => setPreset(v as AnalysisPreset)}
              className="grid gap-2 sm:grid-cols-3"
            >
              {PRESETS.map((p) => (
                <label
                  key={p.id}
                  htmlFor={`preset-${p.id}`}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-lg bg-secondary p-3 transition-colors hover:bg-popover',
                    preset === p.id && 'bg-popover shadow-[var(--spotify-shadow-medium)]',
                  )}
                >
                  <RadioGroupItem value={p.id} id={`preset-${p.id}`} className="mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-sm font-bold">{p.label}</span>
                    <p className="text-xs text-muted-foreground">{p.hint}</p>
                  </div>
                </label>
              ))}
            </RadioGroup>
          </fieldset>

          <Button type="submit" size="lg" disabled={loading || !ticker.trim()}>
            {loading ? '启动中…' : '开始分析'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
