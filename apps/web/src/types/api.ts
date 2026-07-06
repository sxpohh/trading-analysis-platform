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

export type ReportResponse = {
  job_id: string
  status: string
  report: string | null
}

export type AppView = 'home' | 'progress' | 'report'
