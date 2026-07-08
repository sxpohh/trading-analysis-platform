import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowLeftRight,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Play,
  Search,
} from 'lucide-react'
import {
  createAlphaBench,
  createAlphaCompare,
  fetchAlpha,
  listAlphas,
  subscribeAlphaBenchStream,
  subscribeAlphaCompareStream,
} from '@/api/vibeClient'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  SORT_OPTIONS,
  UNIVERSE_OPTIONS,
  ZOO_CARDS,
  fmtAlphaNum,
  metaString,
  parseAlphaIds,
} from '@/lib/vibe-alpha'
import { cn } from '@/lib/utils'
import type {
  AlphaBenchProgress,
  AlphaBenchResult,
  AlphaBenchTopRow,
  AlphaCompareResult,
  AlphaDetailResponse,
  AlphaSummary,
} from '@/types/vibe'
import { humanizeError } from '@/utils/errors'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const PAGE_SIZE = 50

type JobStatus = 'idle' | 'submitting' | 'streaming' | 'done' | 'error'

export function ResearchAlphaPage() {
  const { pathname } = useLocation()
  const params = useParams<{ alphaId?: string }>()

  if (pathname.endsWith('/bench')) return <AlphaBenchView />
  if (pathname.endsWith('/compare')) return <AlphaCompareView />
  if (params.alphaId) return <AlphaDetailView alphaId={params.alphaId} />
  return <AlphaBrowseView />
}

function AlphaBrowseView() {
  const [alphas, setAlphas] = useState<AlphaSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [zooFilter, setZooFilter] = useState('')
  const [themeFilter, setThemeFilter] = useState('')
  const [universeFilter, setUniverseFilter] = useState('')
  const [search, setSearch] = useState('')
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)
  const [total, setTotal] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(() => new Set())
  const [error, setError] = useState<string | null>(null)

  const toggleSelected = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const compareHref =
    selected.size >= 2
      ? `/research/alpha/compare?ids=${[...selected].map(encodeURIComponent).join(',')}`
      : '/research/alpha/compare'

  useEffect(() => {
    let alive = true
    setLoading(true)
    setError(null)
    listAlphas({
      zoo: zooFilter || undefined,
      theme: themeFilter || undefined,
      universe: universeFilter || undefined,
      limit: 1000,
    })
      .then((res) => {
        if (!alive) return
        setAlphas(res.alphas)
        setTotal(res.total)
        setVisibleCount(PAGE_SIZE)
      })
      .catch((err) => {
        if (!alive) return
        setError(humanizeError(err instanceof Error ? err.message : '加载因子失败'))
        setAlphas([])
        setTotal(0)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [zooFilter, themeFilter, universeFilter])

  const themeOptions = useMemo(() => {
    const set = new Set<string>()
    for (const a of alphas) for (const t of a.theme || []) set.add(t)
    return Array.from(set).sort()
  }, [alphas])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return alphas
    return alphas.filter(
      (a) =>
        a.id.toLowerCase().includes(q) || (a.nickname || '').toLowerCase().includes(q),
    )
  }, [alphas, search])

  const visible = filtered.slice(0, visibleCount)

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <FlaskConical className="size-3.5" />
          Alpha 因子库
        </div>
        <h2 className="text-lg font-semibold">
          {loading ? '加载中…' : `${total} 个预置因子`}
        </h2>
        <p className="text-sm text-muted-foreground">
          浏览 Qlib / Kakushadze 101 / GTJA 等因子库，运行 bench 评分或 head-to-head 对比。
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ZOO_CARDS.map((z) => {
          const active = zooFilter === z.id
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => setZooFilter(active ? '' : z.id)}
              className={cn(
                'space-y-2 rounded-xl border p-4 text-left transition hover:border-primary/50',
                active && 'border-primary ring-1 ring-primary/30',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{z.title}</span>
                <span className="font-mono text-xs text-muted-foreground">{z.approxCount}</span>
              </div>
              <p className="line-clamp-3 text-xs text-muted-foreground">{z.description}</p>
            </button>
          )
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-xl border bg-card p-4 md:flex-row md:items-end">
        <div className="min-w-0 flex-1">
          <label htmlFor="alpha-search" className="mb-1 block text-xs text-muted-foreground">
            搜索
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="alpha-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setVisibleCount(PAGE_SIZE)
              }}
              placeholder="按 ID 或昵称搜索"
              className="pl-9"
            />
          </div>
        </div>
        <div className="md:w-36">
          <label htmlFor="alpha-zoo" className="mb-1 block text-xs text-muted-foreground">
            因子库
          </label>
          <select
            id="alpha-zoo"
            value={zooFilter}
            onChange={(e) => setZooFilter(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="">全部</option>
            {ZOO_CARDS.map((z) => (
              <option key={z.id} value={z.id}>
                {z.title}
              </option>
            ))}
          </select>
        </div>
        <div className="md:w-36">
          <label htmlFor="alpha-theme" className="mb-1 block text-xs text-muted-foreground">
            主题
          </label>
          <select
            id="alpha-theme"
            value={themeFilter}
            onChange={(e) => setThemeFilter(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="">全部</option>
            {themeOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="md:w-40">
          <label htmlFor="alpha-universe" className="mb-1 block text-xs text-muted-foreground">
            标的池
          </label>
          <select
            id="alpha-universe"
            value={universeFilter}
            onChange={(e) => setUniverseFilter(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="">全部</option>
            {UNIVERSE_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
        <Link to={compareHref}>
          <Button variant="outline" className="w-full md:w-auto">
            <ArrowLeftRight className="size-3.5" />
            对比{selected.size >= 2 ? ` (${selected.size})` : ''}
          </Button>
        </Link>
        <Link to="/research/alpha/bench">
          <Button className="w-full md:w-auto">
            <Play className="size-3.5" />
            运行 Bench
          </Button>
        </Link>
      </div>

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="w-10 px-3 py-2" />
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2">库</th>
              <th className="hidden px-3 py-2 md:table-cell">主题</th>
              <th className="hidden px-3 py-2 lg:table-cell">标的池</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  <Loader2 className="mx-auto size-5 animate-spin" />
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  无匹配因子
                </td>
              </tr>
            ) : (
              visible.map((a) => (
                <tr key={a.id} className="border-b last:border-0 hover:bg-muted/20">
                  <td className="px-3 py-2">
                    <input
                      type="checkbox"
                      checked={selected.has(a.id)}
                      onChange={() => toggleSelected(a.id)}
                      aria-label={`选择 ${a.id}`}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      to={`/research/alpha/${encodeURIComponent(a.id)}`}
                      className="font-mono text-xs text-primary hover:underline"
                    >
                      {a.id}
                    </Link>
                    {a.nickname && (
                      <div className="text-xs text-muted-foreground">{a.nickname}</div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant="outline">{a.zoo}</Badge>
                  </td>
                  <td className="hidden px-3 py-2 text-xs text-muted-foreground md:table-cell">
                    {(a.theme || []).join(', ') || '—'}
                  </td>
                  <td className="hidden px-3 py-2 text-xs text-muted-foreground lg:table-cell">
                    {(a.universe || []).join(', ') || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {visibleCount < filtered.length && (
        <div className="text-center">
          <Button variant="outline" onClick={() => setVisibleCount((n) => n + PAGE_SIZE)}>
            加载更多（{visible.length}/{filtered.length}）
          </Button>
        </div>
      )}
    </div>
  )
}

function AlphaDetailView({ alphaId }: { alphaId: string }) {
  const [detail, setDetail] = useState<AlphaDetailResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let alive = true
    setLoading(true)
    fetchAlpha(alphaId)
      .then((res) => {
        if (alive) setDetail(res)
      })
      .catch((err) => {
        if (alive) setError(humanizeError(err instanceof Error ? err.message : '加载失败'))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [alphaId])

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (error || !detail) {
    return (
      <div className="space-y-4">
        <BackLink />
        <p className="text-sm text-destructive">{error ?? '因子不存在'}</p>
      </div>
    )
  }

  const a = detail.alpha
  const meta = a.meta || {}
  const formulaLatex = String(meta.formula_latex ?? meta.formula ?? '')
  const nickname = String(meta.nickname ?? '')

  const benchQs = new URLSearchParams({
    zoo: a.zoo,
    universe: Array.isArray(meta.universe) ? String(meta.universe[0] ?? 'csi300') : 'csi300',
  })

  return (
    <div className="space-y-6">
      <BackLink />
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="font-mono text-lg font-semibold">{a.id}</h2>
          <Badge variant="outline">{a.zoo}</Badge>
        </div>
        {nickname && <p className="text-sm text-muted-foreground">{nickname}</p>}
        <Link to={`/research/alpha/bench?${benchQs}`}>
          <Button size="sm" variant="outline">
            <Play className="size-3.5" />
            对该库运行 Bench
          </Button>
        </Link>
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">公式</h3>
        <pre className="overflow-x-auto rounded-xl border bg-muted/30 p-4 text-xs leading-relaxed">
          <code>{formulaLatex || '无公式'}</code>
        </pre>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">元数据</h3>
        <div className="overflow-hidden rounded-xl border">
          <table className="w-full text-sm">
            <tbody>
              <MetaRow label="主题" value={metaString(meta, 'theme')} />
              <MetaRow label="标的池" value={metaString(meta, 'universe')} />
              <MetaRow label="频率" value={metaString(meta, 'frequency')} />
              <MetaRow label="衰减周期" value={metaString(meta, 'decay_horizon')} />
              <MetaRow label="最小预热 bars" value={metaString(meta, 'min_warmup_bars')} />
              <MetaRow label="需要行业" value={metaString(meta, 'requires_sector')} />
              <MetaRow label="模块路径" value={a.module_path || '—'} last />
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium text-muted-foreground">源码</h3>
        <details className="rounded-xl border bg-card">
          <summary className="cursor-pointer px-4 py-3 text-sm font-medium select-none hover:bg-muted/40">
            查看源码（{(detail.source_code || '').split('\n').length} 行）
          </summary>
          <pre className="overflow-x-auto border-t bg-muted/30 p-4 text-xs leading-relaxed">
            <code>{detail.source_code || '无源码'}</code>
          </pre>
        </details>
      </section>
    </div>
  )
}

function MetaRow({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <tr className={cn(!last && 'border-b', 'hover:bg-muted/20')}>
      <td className="w-1/3 px-4 py-2 text-xs text-muted-foreground">{label}</td>
      <td className="break-all px-4 py-2 font-mono text-xs">{value}</td>
    </tr>
  )
}

function AlphaBenchView() {
  const [searchParams] = useSearchParams()
  const [zoo, setZoo] = useState(searchParams.get('zoo') || 'alpha101')
  const [universe, setUniverse] = useState(searchParams.get('universe') || 'csi300')
  const [period, setPeriod] = useState(searchParams.get('period') || '2020-2025')
  const [top, setTop] = useState(Number(searchParams.get('top') || '20'))
  const [status, setStatus] = useState<JobStatus>('idle')
  const [progress, setProgress] = useState<AlphaBenchProgress | null>(null)
  const [result, setResult] = useState<AlphaBenchResult | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const unsubscribeRef = useRef<(() => void) | null>(null)

  useEffect(() => () => unsubscribeRef.current?.(), [])

  const startBench = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'submitting' || status === 'streaming') return
    setStatus('submitting')
    setProgress(null)
    setResult(null)
    setFormError(null)
    unsubscribeRef.current?.()
    const safeTop = Number.isFinite(top) && top > 0 ? top : 20
    try {
      const res = await createAlphaBench({ zoo, universe, period, top: safeTop })
      setStatus('streaming')
      unsubscribeRef.current = subscribeAlphaBenchStream(res.job_id, {
        onProgress: setProgress,
        onResult: (data) => setResult(data as AlphaBenchResult),
        onDone: () => setStatus('done'),
        onError: (msg) => {
          if (msg.toLowerCase().includes('single-asset')) {
            setFormError(`${msg} 请尝试 sp500 或 csi300。`)
          } else {
            setFormError(msg)
          }
          setStatus('error')
        },
      })
    } catch (err) {
      const msg = humanizeError(err instanceof Error ? err.message : '启动失败')
      if (msg.toLowerCase().includes('single-asset')) {
        setFormError(`${msg} 请尝试 sp500 或 csi300。`)
      } else {
        setFormError(msg)
      }
      setStatus('error')
    }
  }

  const busy = status === 'submitting' || status === 'streaming'
  const themeChartData = result
    ? Object.entries(result.by_theme).map(([theme, v]) => ({
        theme,
        alive: v.alive,
        reversed: v.reversed,
        dead: v.dead,
      }))
    : []

  return (
    <div className="space-y-6">
      <BackLink />
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <Play className="size-3.5" />
          Bench 评分
        </div>
        <h2 className="text-lg font-semibold">因子库批量评分</h2>
        <p className="text-sm text-muted-foreground">
          对选定因子库在指定标的池与时间段内计算 IC/IR，分类 alive / reversed / dead。
        </p>
      </div>

      <form
        onSubmit={startBench}
        className="grid grid-cols-1 items-end gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <FieldSelect label="因子库" value={zoo} onChange={setZoo} disabled={busy}>
          {ZOO_CARDS.map((z) => (
            <option key={z.id} value={z.id}>
              {z.title}
            </option>
          ))}
        </FieldSelect>
        <FieldSelect label="标的池" value={universe} onChange={setUniverse} disabled={busy}>
          {UNIVERSE_OPTIONS.map((u) => (
            <option key={u.value} value={u.value}>
              {u.label}
            </option>
          ))}
        </FieldSelect>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">时间段</label>
          <Input value={period} onChange={(e) => setPeriod(e.target.value)} disabled={busy} />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Top N</label>
          <Input
            type="number"
            min={1}
            value={top}
            onChange={(e) => setTop(Number(e.target.value))}
            disabled={busy}
          />
        </div>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Play className="size-4" />}
          {busy ? '运行中…' : '开始'}
        </Button>
      </form>

      {formError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {formError}
        </div>
      )}

      {progress && (
        <div className="text-sm text-muted-foreground">
          进度 {progress.n_done}/{progress.n_total}
          {progress.current_alpha_id ? ` · 当前 ${progress.current_alpha_id}` : ''}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <StatBadge label="Alive" value={result.alive} tone="green" />
            <StatBadge label="Reversed" value={result.reversed} tone="amber" />
            <StatBadge label="Dead" value={result.dead} tone="red" />
            {result.skipped !== undefined && (
              <StatBadge label="Skipped" value={result.skipped} tone="muted" />
            )}
          </div>

          {themeChartData.length > 0 && (
            <div className="h-64 rounded-xl border p-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={themeChartData}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                  <XAxis dataKey="theme" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Bar dataKey="alive" stackId="a" fill="hsl(var(--chart-1))" name="Alive" />
                  <Bar dataKey="reversed" stackId="a" fill="hsl(var(--chart-2))" name="Reversed" />
                  <Bar dataKey="dead" stackId="a" fill="hsl(var(--chart-3))" name="Dead" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          <BenchTable title="Top 5 by IR" rows={result.top5_by_ir} />
          {result.dead_examples.length > 0 && (
            <BenchTable title="Dead 示例" rows={result.dead_examples} />
          )}
        </div>
      )}

      {status === 'done' && (
        <div className="flex items-center gap-2 text-sm text-green-600">
          <CheckCircle2 className="size-4" />
          Bench 完成
        </div>
      )}
    </div>
  )
}

function AlphaCompareView() {
  const [searchParams] = useSearchParams()
  const initialIds = useMemo(
    () => parseAlphaIds(searchParams.get('ids') || '').join(', '),
    [searchParams],
  )
  const [idsText, setIdsText] = useState(initialIds)
  const [universe, setUniverse] = useState('csi300')
  const [period, setPeriod] = useState('2020-2025')
  const [sort, setSort] = useState('ir')
  const [status, setStatus] = useState<JobStatus>('idle')
  const [progress, setProgress] = useState<AlphaBenchProgress | null>(null)
  const [result, setResult] = useState<AlphaCompareResult | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const unsubscribeRef = useRef<(() => void) | null>(null)
  const ids = useMemo(() => parseAlphaIds(idsText), [idsText])

  useEffect(() => () => unsubscribeRef.current?.(), [])

  const startCompare = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'submitting' || status === 'streaming') return
    if (ids.length < 2) {
      setFormError('请至少输入 2 个不同的因子 ID')
      return
    }
    setStatus('submitting')
    setProgress(null)
    setResult(null)
    setFormError(null)
    unsubscribeRef.current?.()
    try {
      const res = await createAlphaCompare({ alpha_ids: ids, universe, period, sort })
      setStatus('streaming')
      unsubscribeRef.current = subscribeAlphaCompareStream(res.job_id, {
        onProgress: setProgress,
        onResult: (data) => setResult(data as AlphaCompareResult),
        onDone: () => setStatus('done'),
        onError: (msg) => {
          setFormError(msg)
          setStatus('error')
        },
      })
    } catch (err) {
      setFormError(humanizeError(err instanceof Error ? err.message : '启动失败'))
      setStatus('error')
    }
  }

  const busy = status === 'submitting' || status === 'streaming'
  const deltaKey = `delta_${sort}_vs_best`

  return (
    <div className="space-y-6">
      <BackLink />
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <ArrowLeftRight className="size-3.5" />
          Head-to-head 对比
        </div>
        <h2 className="text-lg font-semibold">因子对比</h2>
        <p className="text-sm text-muted-foreground">
          对选定的多个因子在同一标的池与时间段内并排比较 IC/IR。
        </p>
      </div>

      <form onSubmit={startCompare} className="space-y-3 rounded-xl border bg-card p-4">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">
            因子 ID（逗号或空格分隔，至少 2 个）
          </label>
          <Input
            value={idsText}
            onChange={(e) => setIdsText(e.target.value)}
            disabled={busy}
            placeholder="alpha101_001, alpha101_002"
          />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <FieldSelect label="标的池" value={universe} onChange={setUniverse} disabled={busy}>
            {UNIVERSE_OPTIONS.map((u) => (
              <option key={u.value} value={u.value}>
                {u.label}
              </option>
            ))}
          </FieldSelect>
          <div>
            <label className="mb-1 block text-xs text-muted-foreground">时间段</label>
            <Input value={period} onChange={(e) => setPeriod(e.target.value)} disabled={busy} />
          </div>
          <FieldSelect label="排序" value={sort} onChange={setSort} disabled={busy}>
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </FieldSelect>
          <Button type="submit" disabled={busy} className="self-end">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <ArrowLeftRight className="size-4" />}
            {busy ? '对比中…' : '开始对比'}
          </Button>
        </div>
      </form>

      {formError && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {formError}
        </div>
      )}

      {progress && (
        <div className="text-sm text-muted-foreground">
          进度 {progress.n_done}/{progress.n_total}
        </div>
      )}

      {result && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span>
              胜者：<strong className="font-mono">{result.winner}</strong>
            </span>
            <Badge variant="outline">
              已对比 {result.n_compared} · 跳过 {result.n_skipped}
            </Badge>
          </div>
          <div className="overflow-hidden rounded-xl border">
            <table className="w-full text-sm">
              <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">ID</th>
                  <th className="px-3 py-2 text-right">IC</th>
                  <th className="px-3 py-2 text-right">IR</th>
                  <th className="px-3 py-2 text-right">Δ vs best</th>
                </tr>
              </thead>
              <tbody>
                {result.ranking.map((r) => (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-muted/20">
                    <td className="px-3 py-2 text-xs">{r.rank}</td>
                    <td className="px-3 py-2 font-mono text-xs">{r.id}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs">
                      {fmtAlphaNum(r.ic_mean)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs">{fmtAlphaNum(r.ir)}</td>
                    <td className="px-3 py-2 text-right font-mono text-xs">
                      {fmtAlphaNum(r[deltaKey])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {result.skipped.length > 0 && (
            <div className="space-y-1 text-xs text-muted-foreground">
              <p className="font-medium">跳过的因子：</p>
              {result.skipped.map((s) => (
                <p key={s.id}>
                  <span className="font-mono">{s.id}</span> — {s.reason}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function BenchTable({ title, rows }: { title: string; rows: AlphaBenchTopRow[] }) {
  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium">{title}</h3>
      <div className="overflow-hidden rounded-xl border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/40 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2">ID</th>
              <th className="px-3 py-2 text-right">IC</th>
              <th className="px-3 py-2 text-right">IR</th>
              <th className="px-3 py-2">分类</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0 hover:bg-muted/20">
                <td className="px-3 py-2 font-mono text-xs">{r.id}</td>
                <td className="px-3 py-2 text-right font-mono text-xs">{fmtAlphaNum(r.ic_mean)}</td>
                <td className="px-3 py-2 text-right font-mono text-xs">{fmtAlphaNum(r.ir)}</td>
                <td className="px-3 py-2">
                  <CategoryBadge category={r.category} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function CategoryBadge({ category }: { category: AlphaBenchTopRow['category'] }) {
  const tone =
    category === 'alive'
      ? 'bg-green-500/10 text-green-700 dark:text-green-300'
      : category === 'reversed'
        ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
        : 'bg-red-500/10 text-red-700 dark:text-red-300'
  const label = category === 'alive' ? 'Alive' : category === 'reversed' ? 'Reversed' : 'Dead'
  return (
    <span className={cn('inline-block rounded-full px-2 py-0.5 text-[10px] font-medium', tone)}>
      {label}
    </span>
  )
}

function StatBadge({
  label,
  value,
  tone,
}: {
  label: string
  value: number
  tone: 'green' | 'amber' | 'red' | 'muted'
}) {
  const colors = {
    green: 'border-green-500/30 bg-green-500/5',
    amber: 'border-amber-500/30 bg-amber-500/5',
    red: 'border-red-500/30 bg-red-500/5',
    muted: 'border-border bg-muted/30',
  }
  return (
    <div className={cn('rounded-lg border px-4 py-2', colors[tone])}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  )
}

function FieldSelect({
  label,
  value,
  onChange,
  disabled,
  children,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <label className="mb-1 block text-xs text-muted-foreground">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="w-full rounded-lg border bg-background px-3 py-2 text-sm disabled:opacity-50"
      >
        {children}
      </select>
    </div>
  )
}

function BackLink() {
  const navigate = useNavigate()
  return (
    <button
      type="button"
      onClick={() => navigate('/research/alpha')}
      className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="size-3.5" />
      返回因子库
    </button>
  )
}
