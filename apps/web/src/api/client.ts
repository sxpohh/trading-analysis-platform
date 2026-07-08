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
import { getAuthToken } from './auth'

const API_BASE = '/api'
const API_KEY = (import.meta.env.VITE_API_KEY as string | undefined)?.trim() ?? ''

function apiHeaders(extra: Record<string, string> = {}): HeadersInit {
  const headers: Record<string, string> = { ...extra }
  const token = getAuthToken()
  if (token) {
    headers.Authorization = `Bearer ${token}`
  } else if (API_KEY) {
    headers['X-API-Key'] = API_KEY
  }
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
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchJobEvents(jobId: string): Promise<{ events: AgentEvent[] }> {
  const res = await fetch(`${API_BASE}/jobs/${jobId}/events`, apiInit())
  if (!res.ok) throw new Error(await parseError(res))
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
  preset: string = 'standard',
): Promise<BatchAnalyzeResponse> {
  const res = await fetch(`${API_BASE}/analyze/batch`, apiInit({
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tickers, date, preset }),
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
  let finished = false
  let reconnectAttempt = 0
  let parseFailures = 0
  let eventCount = 0
  const maxReconnect = 5
  const maxParseFailures = 3
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  const controller = new AbortController()

  const streamUrl = () => {
    const params = new URLSearchParams()
    if (eventCount > 0) params.set('after', String(eventCount))
    const qs = params.toString()
    return `${API_BASE}/stream/${jobId}${qs ? `?${qs}` : ''}`
  }

  const cleanup = () => {
    if (reconnectTimer) clearTimeout(reconnectTimer)
    reconnectTimer = null
  }

  const handlePayload = (raw: string, eventType: string) => {
    try {
      const data = JSON.parse(raw) as AgentEvent
      parseFailures = 0
      if (eventType !== 'comment') {
        eventCount += 1
        onEvent(data)
      }
      if (data.type === 'complete' && !finished) {
        finished = true
        onComplete()
        cleanup()
        controller.abort()
      }
      if (data.type === 'error' && !finished) {
        finished = true
        onError(new Error(data.message || '分析失败'))
        cleanup()
        controller.abort()
      }
    } catch {
      parseFailures += 1
      if (parseFailures >= maxParseFailures && !finished) {
        finished = true
        onError(new Error('SSE 数据解析失败，请刷新页面重试'))
        cleanup()
        controller.abort()
      } else if (import.meta.env.DEV) {
        console.warn('SSE parse failed')
      }
    }
  }

  const scheduleReconnect = () => {
    if (finished || controller.signal.aborted) return
    if (reconnectAttempt >= maxReconnect) {
      finished = true
      onError(new Error('SSE 连接中断，请稍后重试'))
      cleanup()
      return
    }
    reconnectAttempt += 1
    reconnectTimer = setTimeout(() => void connect(), Math.min(1000 * 2 ** reconnectAttempt, 8000))
  }

  async function connect() {
    if (finished || controller.signal.aborted) return
    try {
      const res = await fetch(streamUrl(), {
        headers: apiHeaders({ Accept: 'text/event-stream' }),
        signal: controller.signal,
      })
      if (!res.ok || !res.body) {
        throw new Error(await parseError(res))
      }
      reconnectAttempt = 0
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let currentEvent = 'message'
      let dataLines: string[] = []

      const flush = () => {
        if (dataLines.length === 0) return
        const raw = dataLines.join('\n')
        dataLines = []
        handlePayload(raw, currentEvent)
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (line.startsWith('event:')) {
            flush()
            currentEvent = line.slice(6).trim() || 'message'
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim())
          } else if (line === '') {
            flush()
            currentEvent = 'message'
          }
        }
      }
      flush()
      scheduleReconnect()
    } catch (err) {
      if (controller.signal.aborted || finished) return
      scheduleReconnect()
    }
  }

  void connect()

  return () => {
    finished = true
    cleanup()
    controller.abort()
  }
}
