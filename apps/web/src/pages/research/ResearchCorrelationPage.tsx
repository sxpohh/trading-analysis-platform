import { useState } from 'react'
import { fetchCorrelation } from '@/api/vibeClient'
import { CorrelationHeatmap } from '@/components/research/CorrelationHeatmap'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { CorrelationResult } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

const WINDOWS = [30, 60, 90, 180, 365] as const

export function ResearchCorrelationPage() {
  const [codes, setCodes] = useState('000001.SZ,600519.SH,000858.SZ,601318.SH')
  const [days, setDays] = useState<number>(90)
  const [method, setMethod] = useState<'pearson' | 'spearman'>('pearson')
  const [result, setResult] = useState<CorrelationResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const compute = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchCorrelation(codes, days, method)
      setResult(data)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '计算失败'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        基于日收益率计算资产相关性矩阵（数据来自 Vibe 侧车 loader）
      </p>

      <div className="space-y-4 rounded-xl border border-border/60 bg-card/40 p-4">
        <label className="block space-y-1.5 text-sm">
          <span className="font-medium">标的代码（逗号分隔）</span>
          <Input value={codes} onChange={(e) => setCodes(e.target.value)} />
          <span className="text-xs text-muted-foreground">例：600519.SH,000858.SZ,BTC-USDT</span>
        </label>

        <div className="flex flex-wrap gap-4">
          <div className="space-y-1.5">
            <span className="text-sm font-medium">窗口（天）</span>
            <div className="flex flex-wrap gap-1.5">
              {WINDOWS.map((w) => (
                <Button
                  key={w}
                  type="button"
                  size="sm"
                  variant={days === w ? 'default' : 'outline'}
                  onClick={() => setDays(w)}
                >
                  {w}d
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <span className="text-sm font-medium">方法</span>
            <div className="flex gap-1.5">
              {(['pearson', 'spearman'] as const).map((m) => (
                <Button
                  key={m}
                  type="button"
                  size="sm"
                  variant={method === m ? 'default' : 'outline'}
                  onClick={() => setMethod(m)}
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>
        </div>

        <Button onClick={() => void compute()} disabled={loading}>
          {loading ? '计算中…' : '计算相关性'}
        </Button>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </div>
      )}

      {result && <CorrelationHeatmap result={result} />}
    </div>
  )
}
