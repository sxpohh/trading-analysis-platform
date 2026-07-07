export type AgentEvent = {
  type: string
  agent: string
  message: string
  phase_id?: string
  status?: string
  progress_pct?: number
  label?: string
  role?: string
}

export type AnalyzeResponse = {
  job_id: string
  ticker: string
  date: string
  mode?: string
  preset?: string
}

export type AnalysisPreset = 'quick' | 'standard' | 'deep'

export type ReportMeta = {
  ticker?: string
  date?: string
  created_at?: string
  duration_sec?: number | null
  mode?: string
  preset?: string
  engine?: string
  provider?: string
  quick_think_llm?: string
  deep_think_llm?: string
  response_language?: string
  usage?: {
    estimated_tokens?: number
    estimated_cost_cny?: number
    cost_note?: string
  }
}

export type ReportSection = {
  title?: string
  markdown?: string
  bull?: string
  bear?: string
  judge?: string
  history?: string
  aggressive?: string
  neutral?: string
  conservative?: string
}

export type TradeDecision = {
  signal?: string
  confidence?: number
  size_fraction?: number
  target_price?: number | null
  stop_loss?: number | null
  rationale?: string
}

export type EvidenceItem = {
  source: string
  label: string
  claim: string
  polarity: 'support' | 'neutral' | 'risk' | string
}

export type ReportInsights = {
  thesis?: string | null
  counter_thesis?: string | null
  confidence_explanation?: string | null
  evidence?: EvidenceItem[]
}

export type NewsHighlight = {
  date?: string
  title: string
  summary?: string
}

export type FundamentalsMetric = {
  key: string
  label: string
  value?: string | null
  available: boolean
}

export type ReportHighlights = {
  news?: NewsHighlight[]
  fundamentals?: FundamentalsMetric[]
}

export type MemoryMatchRow = {
  situation: string
  lesson: string
  similarity: number
  metadata?: Record<string, unknown>
}

export type MemorySlotContext = {
  key: string
  label: string
  stored_count: number
  matches: MemoryMatchRow[]
}

export type ReflectionLesson = {
  component: string
  label: string
  ticker?: string | null
  trade_date?: string | null
  signal?: string | null
  realised_return?: number | null
  lesson: string
}

export type ReflectionContext = {
  ran_for_this_run?: boolean
  note?: string
  recent_lessons?: ReflectionLesson[]
}

export type MemoryContext = {
  query_preview?: string
  slots?: MemorySlotContext[]
  reflection?: ReflectionContext
}

export type UserVerdict = {
  job_id: string
  verdict: string
  note?: string | null
  updated_at?: string
}

export type ReportData = {
  job_id?: string
  status?: string
  meta?: ReportMeta
  decision?: TradeDecision | null
  insights?: ReportInsights | null
  highlights?: ReportHighlights | null
  memory_context?: MemoryContext | null
  sections?: Record<string, ReportSection>
  exports?: { markdown?: string }
}

export type ReportResponse = {
  job_id: string
  status: string
  report: string | null
  data?: ReportData | null
  error?: string | null
  verdict?: UserVerdict | null
}

export type ReportTab = 'summary' | 'market' | 'sentiment' | 'news' | 'fundamentals' | 'debate' | 'full'

export type JobSummary = {
  id: string
  ticker: string
  trade_date: string
  status: string
  mode: string
  created_at: string
  completed_at?: string | null
  duration_sec?: number | null
  signal?: string | null
}

export type JobsResponse = {
  jobs: JobSummary[]
}

export type MarketCandle = {
  time: string
  open: number
  high: number
  low: number
  close: number
}

export type MarketResponse = {
  ticker: string
  name: string
  currency: string
  last_price: number | null
  as_of?: string | null
  source?: string | null
  marker_date?: string | null
  candles: MarketCandle[]
}

export type WatchlistItem = {
  id: number
  ticker: string
  note?: string | null
  created_at: string
  last_analyzed_at?: string | null
  last_job_id?: string | null
  last_signal?: string | null
}

export type TickerTimelineItem = {
  id: string
  ticker: string
  trade_date: string
  preset?: string
  completed_at?: string | null
  created_at: string
  signal?: string | null
  verdict?: string | null
  verdict_note?: string | null
}

export type TickerTimelineResponse = {
  ticker: string
  items: TickerTimelineItem[]
}

export type WatchlistResponse = {
  items: WatchlistItem[]
}

export type QueueJob = {
  id: string
  ticker: string
  trade_date: string
  status: string
  mode: string
  batch_id?: string | null
  created_at: string
}

export type QueueStats = {
  queued: number
  running: number
  total_active: number
}

export type QueueResponse = {
  jobs: QueueJob[]
  stats: QueueStats
}

export type BatchAnalyzeResponse = {
  batch_id: string
  date: string
  jobs: { job_id: string; ticker: string; status: string }[]
}

export type DashboardRecentJob = JobSummary & {
  verdict?: string | null
  verdict_note?: string | null
}

export type DashboardResponse = {
  active_jobs: QueueJob[]
  recent_jobs: DashboardRecentJob[]
  watchlist: WatchlistItem[]
  queue: QueueStats
}
