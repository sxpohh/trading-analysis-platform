import type { AgentEvent, AnalyzeResponse, ReportResponse } from '../types/api'

const API_BASE = '/api'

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

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE}/health`)
    if (!res.ok) return false
    const body = await res.json()
    return body.service === 'trading-analysis-api'
  } catch {
    return false
  }
}

export async function startAnalysis(ticker: string, date: string): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ticker, date }),
  })
  if (!res.ok) throw new Error(await parseError(res))
  return res.json()
}

export async function fetchReport(jobId: string): Promise<ReportResponse> {
  const res = await fetch(`${API_BASE}/reports/${jobId}`)
  if (!res.ok) throw new Error(`获取报告失败: ${res.status}`)
  return res.json()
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

  // 默认 message 事件（无 event: 字段时）
  source.onmessage = onSseEvent

  source.onerror = () => {
    if (finished || source.readyState === EventSource.CONNECTING) return
    onError(new Error('SSE 连接中断，请确认 API 在 8001 端口运行'))
    source.close()
  }

  return () => source.close()
}
