import { useState } from 'react'
import { DEFAULT_TICKER, TICKER_HINT } from '@/constants'
import type { AnalysisPreset, WatchlistItem } from '@/types/api'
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

const PRESETS: { id: AnalysisPreset; label: string; hint: string }[] = [
  { id: 'quick', label: '快速', hint: '少轮辩论，约 2–5 分钟' },
  { id: 'standard', label: '标准', hint: '完整流程，约 8–15 分钟' },
  { id: 'deep', label: '深度', hint: '全阶段辩论，约 15–25 分钟' },
]

type HomeProps = {
  onStart: (ticker: string, date: string, preset: AnalysisPreset) => void
  loading?: boolean
  watchlist?: WatchlistItem[]
}

function todayLocal(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function Home({ onStart, loading, watchlist = [] }: HomeProps) {
  const [ticker, setTicker] = useState(DEFAULT_TICKER)
  const [date, setDate] = useState(todayLocal)
  const [preset, setPreset] = useState<AnalysisPreset>('standard')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!ticker.trim()) return
    onStart(ticker.trim().toUpperCase(), date, preset)
  }

  return (
    <Card className="border-border/60 bg-card/90 shadow-sm">
      <CardHeader className="border-b">
        <p className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
          Multi-Agent Research
        </p>
        <CardTitle className="font-serif text-2xl">智能投研分析</CardTitle>
        <CardDescription>
          TradingAgents 多智能体协作引擎 — 输入代码，获取结构化研报与决策摘要。
        </CardDescription>
        <div className="flex flex-wrap gap-2 pt-2">
          {['10 Agents', 'CN · HK · US', 'Structured Output'].map((tag) => (
            <Badge key={tag} variant="secondary">
              {tag}
            </Badge>
          ))}
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {watchlist.length > 0 && (
          <div className="space-y-2">
            <Label className="text-muted-foreground">自选股</Label>
            <div className="flex flex-wrap gap-2">
              {watchlist.map((item) => (
                <Button
                  key={item.id}
                  type="button"
                  variant="outline"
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
              <Label htmlFor="ticker">股票代码</Label>
              <Input
                id="ticker"
                type="text"
                placeholder={TICKER_HINT}
                value={ticker}
                onChange={(e) => setTicker(e.target.value)}
                autoComplete="off"
              />
              <p className="text-xs text-muted-foreground">后缀 .SS / .SZ / .HK 或美股 ticker</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="trade-date">分析日期</Label>
              <Input
                id="trade-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-medium">分析预设</legend>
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
                    'flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors',
                    preset === p.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:bg-muted/50',
                  )}
                >
                  <RadioGroupItem value={p.id} id={`preset-${p.id}`} className="mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="text-sm font-medium">{p.label}</span>
                    <p className="text-xs text-muted-foreground">{p.hint}</p>
                  </div>
                </label>
              ))}
            </RadioGroup>
          </fieldset>

          <Button type="submit" size="lg" disabled={loading || !ticker.trim()} className="w-full sm:w-auto">
            {loading ? '启动中…' : '开始分析'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
