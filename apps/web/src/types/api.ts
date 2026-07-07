export type AgentEvent = {
  type: string
  agent: string
  message: string
}

export type AnalyzeResponse = {
  job_id: string
  ticker: string
  date: string
}

export type ReportMeta = {
  ticker?: string
  date?: string
  created_at?: string
  duration_sec?: number | null
  mode?: string
  engine?: string
  provider?: string
  quick_think_llm?: string
  deep_think_llm?: string
  response_language?: string
}

export type ReportData = {
  job_id?: string
  status?: string
  meta?: ReportMeta
  decision?: Record<string, unknown> | null
}

export type ReportResponse = {
  job_id: string
  status: string
  report: string | null
  data?: ReportData | null
}

export type AppView = 'home' | 'progress' | 'report'
