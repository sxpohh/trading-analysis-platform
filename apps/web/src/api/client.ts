import type { AgentEvent, AnalyzeResponse, ReportResponse } from '../types/api'

const API_BASE = '/api'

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

  source.onmessage = (e) => {
    try {
      const data = JSON.parse(e.data) as AgentEvent
      onEvent(data)
      if (data.type === 'complete') onComplete()
    } catch {
      /* ignore parse errors */
    }
  }

  source.addEventListener('complete', () => {
    onComplete()
    source.close()
  })

  source.onerror = () => {
    onError(new Error('SSE 连接中断'))
    source.close()
  }

  return () => source.close()
}
