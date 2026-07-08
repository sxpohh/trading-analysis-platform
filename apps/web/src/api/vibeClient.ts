import type {
  AlphaBenchProgress,
  AlphaBenchResult,
  AlphaCompareResult,
  AlphaDetailResponse,
  AlphaListResponse,
  CorrelationResult,
  SwarmPreset,
  SwarmRunDetail,
  SwarmRunSummary,
  VibeMessage,
  VibeRunDetail,
  VibeRunListItem,
  VibeSession,
  VibeSSEPayload,
  VibeUploadResult,
  LLMSettings,
  UpdateLLMSettingsRequest,
  DataSourceSettings,
  UpdateDataSourceSettingsRequest,
  ScheduledRun,
} from '@/types/vibe'
import { getAuthToken } from '@/api/auth'

const VIBE_BASE = '/api/vibe'

function vibeHeaders(extra: Record<string, string> = {}): HeadersInit {
  const headers: Record<string, string> = { ...extra }
  const token = getAuthToken()
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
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
  return `Vibe 请求失败 (${res.status})`
}

export async function fetchVibeHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${VIBE_BASE}/health`, { headers: vibeHeaders() })
    return res.ok
  } catch {
    return false
  }
}

export async function createVibeSession(title = ''): Promise<VibeSession> {
  const res = await fetch(`${VIBE_BASE}/sessions`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ title, config: null }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeSession>
}

export async function listVibeSessions(): Promise<VibeSession[]> {
  const res = await fetch(`${VIBE_BASE}/sessions`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeSession[]>
}

export async function fetchVibeMessages(sessionId: string): Promise<VibeMessage[]> {
  const res = await fetch(`${VIBE_BASE}/sessions/${sessionId}/messages`, {
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeMessage[]>
}

export async function sendVibeMessage(sessionId: string, content: string): Promise<unknown> {
  const res = await fetch(`${VIBE_BASE}/sessions/${sessionId}/messages`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ content }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function cancelVibeSession(sessionId: string): Promise<void> {
  await fetch(`${VIBE_BASE}/sessions/${sessionId}/cancel`, {
    method: 'POST',
    headers: vibeHeaders(),
  })
}

export type VibeEventHandler = (eventType: string, data: VibeSSEPayload, eventId?: string) => void

function subscribeSseStream(
  url: string,
  onEvent: VibeEventHandler,
  onError?: (err: Error) => void,
  onStreamEnd?: () => void,
): () => void {
  const controller = new AbortController()

  ;(async () => {
    let sawResult = false
    try {
      const res = await fetch(url, {
        headers: vibeHeaders({ Accept: 'text/event-stream' }),
        signal: controller.signal,
      })
      if (!res.ok || !res.body) {
        throw new Error(await parseError(res))
      }
      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let currentEvent = 'message'
      let currentId: string | undefined
      let dataLines: string[] = []

      const flush = () => {
        if (dataLines.length === 0) return
        const raw = dataLines.join('\n')
        dataLines = []
        try {
          const parsed = JSON.parse(raw) as VibeSSEPayload
          if (currentEvent === 'result') sawResult = true
          onEvent(currentEvent, parsed, currentId)
        } catch {
          onEvent(currentEvent, { content: raw }, currentId)
        }
      }

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (line.startsWith('id:')) {
            currentId = line.slice(3).trim()
          } else if (line.startsWith('event:')) {
            flush()
            currentEvent = line.slice(6).trim() || 'message'
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice(5).trim())
          } else if (line === '') {
            flush()
            currentEvent = 'message'
            currentId = undefined
          }
        }
      }
      flush()
      if (sawResult) onStreamEnd?.()
    } catch (err) {
      if (controller.signal.aborted) return
      if (sawResult) {
        onStreamEnd?.()
        return
      }
      onError?.(err instanceof Error ? err : new Error(String(err)))
    }
  })()

  return () => controller.abort()
}

export function subscribeVibeEvents(
  sessionId: string,
  onEvent: VibeEventHandler,
  onError?: (err: Error) => void,
): () => void {
  const url = `${VIBE_BASE}/sessions/${sessionId}/events?replay=active`
  return subscribeSseStream(url, onEvent, onError)
}

export function subscribeSwarmEvents(
  runId: string,
  onEvent: VibeEventHandler,
  onError?: (err: Error) => void,
): () => void {
  const url = `${VIBE_BASE}/swarm/runs/${runId}/events`
  return subscribeSseStream(url, onEvent, onError)
}

export async function listVibeRuns(limit = 30): Promise<VibeRunListItem[]> {
  const res = await fetch(`${VIBE_BASE}/runs?limit=${limit}`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeRunListItem[]>
}

export async function fetchVibeRun(runId: string): Promise<VibeRunDetail> {
  const res = await fetch(`${VIBE_BASE}/runs/${runId}?chart_payload=summary`, {
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeRunDetail>
}

export async function listSwarmPresets(): Promise<SwarmPreset[]> {
  const res = await fetch(`${VIBE_BASE}/swarm/presets`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<SwarmPreset[]>
}

export async function createSwarmRun(
  presetName: string,
  userVars: Record<string, string>,
): Promise<{ id: string; status: string; preset_name: string }> {
  const res = await fetch(`${VIBE_BASE}/swarm/runs`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ preset_name: presetName, user_vars: userVars }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<{ id: string; status: string; preset_name: string }>
}

export async function listSwarmRuns(limit = 20): Promise<SwarmRunSummary[]> {
  const res = await fetch(`${VIBE_BASE}/swarm/runs?limit=${limit}`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<SwarmRunSummary[]>
}

export async function fetchSwarmRun(runId: string): Promise<SwarmRunDetail> {
  const res = await fetch(`${VIBE_BASE}/swarm/runs/${runId}`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<SwarmRunDetail>
}

export async function cancelSwarmRun(runId: string): Promise<void> {
  const res = await fetch(`${VIBE_BASE}/swarm/runs/${runId}/cancel`, {
    method: 'POST',
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
}

export async function fetchCorrelation(
  codes: string,
  days: number,
  method: 'pearson' | 'spearman',
): Promise<CorrelationResult> {
  const q = new URLSearchParams({
    codes,
    days: String(days),
    method,
  })
  const res = await fetch(`${VIBE_BASE}/correlation?${q}`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<CorrelationResult>
}

export async function listAlphas(params: {
  zoo?: string
  theme?: string
  universe?: string
  limit?: number
} = {}): Promise<AlphaListResponse> {
  const q = new URLSearchParams()
  if (params.zoo) q.set('zoo', params.zoo)
  if (params.theme) q.set('theme', params.theme)
  if (params.universe) q.set('universe', params.universe)
  if (params.limit !== undefined) q.set('limit', String(params.limit))
  const qs = q.toString()
  const res = await fetch(`${VIBE_BASE}/alpha/list${qs ? `?${qs}` : ''}`, {
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<AlphaListResponse>
}

export async function fetchAlpha(alphaId: string): Promise<AlphaDetailResponse> {
  const res = await fetch(`${VIBE_BASE}/alpha/${encodeURIComponent(alphaId)}`, {
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<AlphaDetailResponse>
}

export async function createAlphaBench(body: {
  zoo: string
  universe: string
  period: string
  top?: number
}): Promise<{ status: string; job_id: string }> {
  const res = await fetch(`${VIBE_BASE}/alpha/bench`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<{ status: string; job_id: string }>
}

export async function createAlphaCompare(body: {
  alpha_ids: string[]
  universe: string
  period: string
  sort?: string
}): Promise<{ status: string; job_id: string }> {
  const res = await fetch(`${VIBE_BASE}/alpha/compare`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<{ status: string; job_id: string }>
}

export type AlphaJobEventHandler = {
  onProgress?: (data: AlphaBenchProgress) => void
  onResult?: (data: AlphaBenchResult | AlphaCompareResult) => void
  onDone?: () => void
  onError?: (message: string) => void
}

function subscribeAlphaJobStream(
  path: string,
  handlers: AlphaJobEventHandler,
): () => void {
  let gotResult = false
  return subscribeSseStream(
    `${VIBE_BASE}${path}`,
    (eventType, data) => {
      if (eventType === 'progress') {
        handlers.onProgress?.(data as AlphaBenchProgress)
      } else if (eventType === 'result') {
        gotResult = true
        handlers.onResult?.(data as AlphaBenchResult | AlphaCompareResult)
      } else if (eventType === 'done') {
        handlers.onDone?.()
      } else if (eventType === 'error') {
        const msg =
          typeof data.message === 'string'
            ? data.message
            : typeof data.content === 'string'
              ? data.content
              : '任务流错误'
        handlers.onError?.(msg)
      }
    },
    (err) => handlers.onError?.(err.message),
    () => {
      if (gotResult) handlers.onDone?.()
    },
  )
}

export function subscribeAlphaBenchStream(
  jobId: string,
  handlers: AlphaJobEventHandler,
): () => void {
  return subscribeAlphaJobStream(`/alpha/bench/${encodeURIComponent(jobId)}/stream`, handlers)
}

export function subscribeAlphaCompareStream(
  jobId: string,
  handlers: AlphaJobEventHandler,
): () => void {
  return subscribeAlphaJobStream(`/alpha/compare/${encodeURIComponent(jobId)}/stream`, handlers)
}

export async function uploadVibeFile(file: File): Promise<VibeUploadResult> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${VIBE_BASE}/upload`, {
    method: 'POST',
    headers: vibeHeaders(),
    body: form,
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<VibeUploadResult>
}

export function shadowReportUrl(shadowId: string, format: 'html' | 'pdf' = 'html'): string {
  return `${VIBE_BASE}/shadow-reports/${encodeURIComponent(shadowId)}?format=${format}`
}

export async function fetchLLMSettings(): Promise<LLMSettings> {
  const res = await fetch(`${VIBE_BASE}/settings/llm`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<LLMSettings>
}

export async function updateLLMSettings(body: UpdateLLMSettingsRequest): Promise<LLMSettings> {
  const res = await fetch(`${VIBE_BASE}/settings/llm`, {
    method: 'PUT',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<LLMSettings>
}

export async function fetchDataSourceSettings(): Promise<DataSourceSettings> {
  const res = await fetch(`${VIBE_BASE}/settings/data-sources`, { headers: vibeHeaders() })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<DataSourceSettings>
}

export async function updateDataSourceSettings(
  body: UpdateDataSourceSettingsRequest,
): Promise<DataSourceSettings> {
  const res = await fetch(`${VIBE_BASE}/settings/data-sources`, {
    method: 'PUT',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<DataSourceSettings>
}

export async function listScheduledRuns(params?: {
  status?: string
  limit?: number
}): Promise<ScheduledRun[]> {
  const q = new URLSearchParams()
  if (params?.status) q.set('status', params.status)
  if (params?.limit !== undefined) q.set('limit', String(params.limit))
  const qs = q.toString()
  const res = await fetch(`${VIBE_BASE}/scheduled-runs${qs ? `?${qs}` : ''}`, {
    headers: vibeHeaders(),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<ScheduledRun[]>
}

export async function createScheduledRun(body: {
  prompt: string
  schedule: string
  next_run_at?: number
  config?: Record<string, unknown>
  id?: string
}): Promise<ScheduledRun> {
  const res = await fetch(`${VIBE_BASE}/scheduled-runs`, {
    method: 'POST',
    headers: vibeHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(body),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json() as Promise<ScheduledRun>
}

export async function deleteScheduledRun(jobId: string): Promise<void> {
  const res = await fetch(`${VIBE_BASE}/scheduled-runs/${encodeURIComponent(jobId)}`, {
    method: 'DELETE',
    headers: vibeHeaders(),
  })
  if (!res.ok && res.status !== 204) throw new Error(await parseError(res))
}
