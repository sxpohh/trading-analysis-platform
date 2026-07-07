import type {
  AgentEvent,
  AnalyzeResponse,
  BatchAnalyzeResponse,
  BacktestDetail,
  BacktestsResponse,
  CreateBacktestResponse,
  DashboardResponse,
  JobSummary,
  JobsResponse,
  MarketResponse,
  QueueResponse,
  ReportResponse,
  ShareLinkResponse,
  SharePayload,
  TickerTimelineResponse,
  WatchlistResponse,
} from '../types/api'

const API_BASE = '/api'
const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined)?.trim() ?? ''

function apiHeaders(extra: Record<string, string> = {}): HeadersInit {
  const headers: Record<string, string> = { ...extra }
  if (API_KEY) headers['X-API-Key'] = API_KEY
  return headers
}

function apiInit(init: RequestInit = {}): RequestInit {
  const headers = apiHeaders(
    init.headers instanceof Headers
      ? Object.fromEntries(init.headers.entries())
      : (init.headers as Record<string, string> | undefined) ?? {},
  )
  return { ...init, headers }
}

/** SSE 自定义 event 类型（须与后端 event.get("type") 一致） */
const SSE_EVENT_TYPES = [
  'message',
  'phase',
  'complete',
  'error',
  'agent_start',
  'agent_thinking',
  'agent_done',
  'debate',
] as const

async function parseError(res: Response): Promise<string> {
  try {
    const body = await res.json()
    if (body.detail) {
      return typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail)
    }
  } catch {
    /* ignore */
  }
  return `请求失败 (${res.status})`
}

export type ApiHealth = {
  ok: boolean
  mode?: string
}

export async function fetchApiHealth(): Promise<ApiHealth> {
  try {
    const res = await fetch(`${API_BASE}/health`)
    if (!res.ok) return { ok: false }
    const body = await res.json()
    return {
      ok: body.service === 'trading-analysis-api',
      mode: typeof body.mode === 'string' ? body.mode : undefined,
    }
  } catch {
    return { ok: false }
  }
}

export async function checkApiHealth(): Promise<boolean> {
  const health = await fetchApiHealth()
  return health.ok
}

export async function startAnalysis(
  ticker: string,
  date: string,
  preset: string = 'standard',
): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/analyze`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticker, date, preset }),
  }))
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchReport(jobId: string): Promise<ReportResponse> {
  const res = await fetch(`${API_BASE}/reports/${jobId}`, apiInit())
  if (!res.ok) throw new Error(`获取报告失败: ${res.status}`)
  return res.json()
}

export async function fetchJobs(ticker?: string): Promise<JobsResponse> {
  const params = new URLSearchParams()
  if (ticker?.trim()) params.set('ticker', ticker.trim().toUpperCase())
  const qs = params.toString()
  const res = await fetch(`${API_BASE}/jobs${qs ? `?${qs}` : ''}`, apiInit())
  if (!res.ok) throw new Error(`获取历史失败: ${res.status}`)
  return res.json()
}

export async function fetchJob(jobId: string): Promise<JobSummary> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}`, apiInit())
  if (!res.ok) throw new Error(`获取任务失败: ${res.status}`)
  return res.json()
}

export async function fetchMarket(ticker: string, date?: string): Promise<MarketResponse> {
  const params = new URLSearchParams()
  if (date) params.set('date', date)
  const qs = params.toString()
  const res = await fetch(`${API_BASE}/market/${encodeURIComponent(ticker)}${qs ? `?${qs}` : ''}`)
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchWatchlist(): Promise<WatchlistResponse> {
  const res = await fetch(`${API_BASE}/watchlist`, apiInit())
  if (!res.ok) throw new Error(`获取自选股失败: ${res.status}`)
  return res.json()
}

export async function addToWatchlist(ticker: string, note = ''): Promise<void> {
  const res = await fetch(`${API_BASE}/watchlist`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticker, note }),
  }))
  if (!res.ok) throw new Error(await parseError(res))
}

export async function removeFromWatchlist(ticker: string): Promise<void> {
  const res = await fetch(`${API_BASE}/watchlist/${encodeURIComponent(ticker)}`, apiInit({
    method: 'DELETE',
  }))
  if (!res.ok) throw new Error(await parseError(res))
}

export async function startBatchAnalysis(
  tickers: string[],
  date: string,
): Promise<BatchAnalyzeResponse> {
  const res = await fetch(`${API_BASE}/analyze/batch`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tickers, date }),
  }))
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchTickerTimeline(ticker: string): Promise<TickerTimelineResponse> {
  const res = await fetch(`${API_BASE}/tickers/${encodeURIComponent(ticker)}/timeline`, apiInit())
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchQueue(): Promise<QueueResponse> {
  const res = await fetch(`${API_BASE}/queue`, apiInit())
  if (!res.ok) throw new Error(`获取队列失败: ${res.status}`)
  return res.json()
}

export async function fetchDashboard(): Promise<DashboardResponse> {
  const res = await fetch(`${API_BASE}/dashboard`, apiInit())
  if (!res.ok) throw new Error(`获取工作台失败: ${res.status}`)
  return res.json()
}

export async function createBacktest(body: {
  tickers: string[]
  start_date: string
  end_date: string
  frequency?: string
  dry_run?: boolean
}): Promise<CreateBacktestResponse> {
  const res = await fetch(`${API_BASE}/backtests`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }))
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchBacktests(): Promise<BacktestsResponse> {
  const res = await fetch(`${API_BASE}/backtests`, apiInit())
  if (!res.ok) throw new Error(`获取回测列表失败: ${res.status}`)
  return res.json()
}

export async function fetchBacktest(id: string): Promise<BacktestDetail> {
  const res = await fetch(`${API_BASE}/backtests/${id}`, apiInit())
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function createReportShare(jobId: string): Promise<ShareLinkResponse> {
  const res = await fetch(`${API_BASE}/reports/${jobId}/share`, apiInit({ method: 'POST' }))
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function createBacktestShare(backtestId: string): Promise<ShareLinkResponse> {
  const res = await fetch(`${API_BASE}/backtests/${backtestId}/share`, apiInit({ method: 'POST' }))
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchShare(token: string): Promise<SharePayload> {
  const res = await fetch(`${API_BASE}/share/${token}`)
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function saveVerdict(
  jobId: string,
  verdict: string,
  note: string,
): Promise<void> {
  const res = await fetch(`${API_BASE}/reports/${jobId}/verdict`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verdict, note }),
  }))
  if (!res.ok) throw new Error(await parseError(res))
}

export function subscribeToStream(
  jobId: string,
  onEvent: (event: AgentEvent) => void,
  onComplete: () => void,
  onError: (err: Error) => void,
): () => void {
  const source = new EventSource(`${API_BASE}/stream/${jobId}`)
  let finished = false

  const handlePayload = (raw: string) => {
    try {
      const data = JSON.parse(raw) as AgentEvent
      onEvent(data)
      if (data.type === 'complete') {
        finished = true
        onComplete()
        source.close()
      }
      if (data.type === 'error') {
        finished = true
        onError(new Error(data.message || '分析失败'))
        source.close()
      }
    } catch {
      /* ignore parse errors */
    }
  }

  const onSseEvent = (e: Event) => {
    const msg = e as MessageEvent
    if (typeof msg.data === 'string') handlePayload(msg.data)
  }

  for (const type of SSE_EVENT_TYPES) {
    source.addEventListener(type, onSseEvent)
  }
  // 勿再设 source.onmessage —— 与 addEventListener('message') 重复触发

  source.onerror = () => {
    if (finished || source.readyState === EventSource.CONNECTING) return
    onError(new Error('SSE 连接中断，请确认 API 在 8001 端口运行'))
    source.close()
  }

  return () => source.close()
}
