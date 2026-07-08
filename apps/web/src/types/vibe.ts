export type VibeSession = {
  session_id: string
  title: string
  status: string
  created_at: string
  updated_at: string
  last_attempt_id?: string | null
}

export type VibeMessage = {
  message_id: string
  session_id: string
  role: string
  content: string
  created_at: string
  linked_attempt_id?: string | null
  metadata?: Record<string, unknown> | null
}

export type VibeSSEPayload = {
  type?: string
  role?: string
  content?: string
  message?: string
  tool?: string
  status?: string
  [key: string]: unknown
}

export type VibeRunListItem = {
  run_id: string
  status: string
  created_at: string
  prompt?: string
  total_return?: number
  sharpe?: number
  codes?: string[]
  start_date?: string
  end_date?: string
}

export type VibeBacktestMetrics = Record<string, number | string | null | undefined>

export type VibeEquityPoint = {
  time: string
  value: number
  equity?: number
}

export type VibeRunDetail = {
  status: string
  run_id: string
  prompt?: string
  elapsed_seconds?: number
  metrics?: VibeBacktestMetrics
  equity_curve?: VibeEquityPoint[]
  trade_log?: Array<Record<string, string>>
  analysis?: string
  final_report?: string
}

export type SwarmPreset = {
  name: string
  title: string
  description: string
  agent_count: number
  variables: { name: string; description: string; required: boolean }[]
}

export type SwarmRunSummary = {
  id: string
  preset_name: string
  status: string
  is_stale?: boolean
  created_at: string
  completed_at?: string | null
  task_count: number
  completed_count: number
}

export type SwarmTask = {
  id: string
  agent_id?: string
  status: string
  title?: string
  description?: string
  result_preview?: string
}

export type SwarmRunDetail = {
  id: string
  preset_name: string
  status: string
  is_stale?: boolean
  user_vars: Record<string, string>
  tasks: SwarmTask[]
  created_at: string
  completed_at?: string | null
  final_report?: string | null
}

export type CorrelationResult = {
  labels: string[]
  matrix: number[][]
  method?: string
  days?: number
}

export type ResearchSessionRecord = {
  id: number
  user_id: string
  vibe_session_id: string
  title: string
  created_at: string
}

export type AuthUser = {
  id: string
  email: string
  display_name: string
}

export type AuthResponse = {
  access_token: string
  token_type: string
  user: AuthUser
}

export type AlphaSummary = {
  id: string
  zoo: string
  theme: string[]
  universe: string[]
  nickname?: string
  decay_horizon?: number | null
  min_warmup_bars?: number | null
  requires_sector?: boolean
}

export type AlphaListResponse = {
  status: string
  alphas: AlphaSummary[]
  total: number
  returned: number
  truncated: boolean
}

export type AlphaDetail = {
  id: string
  zoo: string
  module_path?: string
  meta: Record<string, unknown>
}

export type AlphaDetailResponse = {
  status: string
  alpha: AlphaDetail
  source_code: string
}

export type AlphaBenchTopRow = {
  id: string
  ic_mean: number
  ir: number
  theme: string[]
  formula_latex: string
  category: 'alive' | 'reversed' | 'dead'
}

export type AlphaBenchResult = {
  alive: number
  reversed: number
  dead: number
  skipped?: number
  top5_by_ir: AlphaBenchTopRow[]
  dead_examples: AlphaBenchTopRow[]
  by_theme: Record<string, { alive: number; reversed: number; dead: number }>
}

export type AlphaCompareRow = {
  rank: number
  id: string
  zoo: string
  ic_mean: number
  ic_std: number
  ir: number
  ic_positive_ratio: number
  ic_count: number
  [deltaKey: string]: number | string
}

export type AlphaCompareSkip = {
  id: string
  reason: string
}

export type AlphaCompareResult = {
  universe: string
  period: string
  sort: string
  n_compared: number
  n_skipped: number
  winner: string
  ranking: AlphaCompareRow[]
  skipped: AlphaCompareSkip[]
}

export type AlphaBenchProgress = {
  n_done: number
  n_total: number
  current_alpha_id?: string
}

export type VibeUploadResult = {
  status: string
  file_path: string
  filename: string
}

export type LLMProviderOption = {
  name: string
  label: string
  api_key_env?: string | null
  base_url_env: string
  default_model: string
  default_base_url: string
  api_key_required: boolean
  auth_type?: string
  login_command?: string | null
}

export type LLMSettings = {
  provider: string
  model_name: string
  base_url: string
  api_key_env?: string | null
  api_key_configured: boolean
  api_key_hint?: string | null
  api_key_required: boolean
  temperature: number
  timeout_seconds: number
  max_retries: number
  reasoning_effort: string
  sse_timeout_seconds: number
  env_path: string
  providers: LLMProviderOption[]
}

export type UpdateLLMSettingsRequest = {
  provider: string
  model_name: string
  base_url: string
  api_key?: string
  clear_api_key?: boolean
  temperature: number
  timeout_seconds: number
  max_retries: number
  reasoning_effort?: string
}

export type DataSourceSettings = {
  tushare_token_configured: boolean
  tushare_token_hint?: string | null
  baostock_supported: boolean
  baostock_installed: boolean
  baostock_message: string
  env_path: string
}

export type UpdateDataSourceSettingsRequest = {
  tushare_token?: string
  clear_tushare_token?: boolean
}

export type ScheduledRun = {
  id: string
  prompt: string
  schedule: string
  next_run_at: number
  status: string
  created_at: number
  config: Record<string, unknown>
}
