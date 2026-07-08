export type AgentEvent = {
  type: string
  agent: string
  message: string
  phase_id?: string
  status?: string
  progress_pct?: number
  label?: string
  role?: string
  truncated?: boolean
  full_length?: number
  full_message?: string
  tool_calls?: { name: string; args: Record<string, unknown> }[]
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
  data_sources?: string[]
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

export type ReportTab =
  | 'summary'
  | 'market'
  | 'sentiment'
  | 'news'
  | 'fundamentals'
  | 'situation_summary'
  | 'trader_plan'
  | 'final_decision'
  | 'debate'
  | 'full'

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
  error?: string | null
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
  last_job_status?: string | null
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

export type BacktestSummaryMetrics = {
  sharpe?: number | null
  hit_rate?: number | null
  total_return?: number | null
  trade_count?: number
}

export type BacktestListItem = {
  id: string
  tickers: string[]
  start_date: string
  end_date: string
  frequency: string
  dry_run: boolean
  status: string
  created_at: string
  completed_at?: string | null
  duration_sec?: number | null
  summary?: BacktestSummaryMetrics | null
}

export type BacktestTrade = {
  ticker: string
  decision_date: string
  dataset_split?: string
  realised_return?: number
  entry_price?: number | null
  exit_price?: number | null
  exit_date?: string | null
  notes?: string
  recommendation?: {
    signal?: string
    confidence?: number | null
    size_fraction?: number | null
  }
}

export type BacktestReport = {
  sharpe?: number
  hit_rate?: number
  expectancy?: number
  avg_trade_return?: number
  worst_drawdown?: number
  total_return?: number
  n_buy?: number
  n_sell?: number
  n_hold?: number
  estimated_cost_usd?: number
  warning_rate?: number
  trades?: BacktestTrade[]
  meta?: Record<string, unknown>
}

export type BacktestDetail = BacktestListItem & {
  error?: string | null
  report?: BacktestReport | null
}

export type BacktestsResponse = {
  backtests: BacktestListItem[]
}

export type CreateBacktestResponse = {
  id: string
  tickers: string[]
  start_date: string
  end_date: string
  frequency: string
  dry_run: boolean
  status: string
}

export type ShareLinkResponse = {
  token: string
  path: string
  expires_at?: string
}

type ShareBase = {
  resource_id: string
  shared_at: string
}

export type ReportSharePayload = ShareBase & {
  type: 'report'
  ticker?: string
  trade_date?: string
  report: string
  data?: ReportData | null
}

export type BacktestSharePayload = ShareBase & {
  type: 'backtest'
  tickers?: string[]
  start_date?: string
  end_date?: string
  frequency?: string
  dry_run?: boolean
  report: BacktestReport
}

export type SharePayload = ReportSharePayload | BacktestSharePayload
