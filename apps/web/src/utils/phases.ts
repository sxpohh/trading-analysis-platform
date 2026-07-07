/** Analysis pipeline phases — aligned with backend stream_mapper.PHASES */
export const ANALYSIS_PHASES = [
  { id: 'market', label: '市场分析' },
  { id: 'social', label: '情绪分析' },
  { id: 'news', label: '新闻分析' },
  { id: 'fundamentals', label: '基本面分析' },
  { id: 'summary', label: '情境摘要' },
  { id: 'debate', label: '多空辩论' },
  { id: 'research_manager', label: '研究经理' },
  { id: 'trader', label: '交易员' },
  { id: 'risk_debate', label: '风控辩论' },
  { id: 'decision', label: '最终决策' },
] as const

export type PhaseStatus = 'pending' | 'running' | 'completed'

export function derivePhaseStates(
  events: { type: string; phase_id?: string; status?: string }[],
): Record<string, PhaseStatus> {
  const states: Record<string, PhaseStatus> = {}
  for (const p of ANALYSIS_PHASES) {
    states[p.id] = 'pending'
  }
  for (const ev of events) {
    if (ev.type !== 'phase' || !ev.phase_id) continue
    const id = ev.phase_id
    if (!(id in states)) continue
    if (ev.status === 'completed') states[id] = 'completed'
    else if (ev.status === 'running') states[id] = 'running'
  }
  return states
}
