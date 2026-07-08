/** Analysis pipeline phases — aligned with backend stream_mapper.PHASES */
export const ANALYSIS_PHASES = [
  { id: 'market', label: '市场分析', hint: '比对价格走势、成交量与关键技术位' },
  { id: 'social', label: '情绪分析', hint: '扫描社交媒体与舆论情绪' },
  { id: 'news', label: '新闻分析', hint: '归纳近期新闻与事件影响' },
  { id: 'fundamentals', label: '基本面分析', hint: '阅读财报、估值与行业地位' },
  { id: 'summary', label: '情境摘要', hint: '压缩四份报告为辩论输入' },
  { id: 'debate', label: '多空辩论', hint: '多方与空方研究员交锋' },
  { id: 'research_manager', label: '研究经理', hint: '裁决多空分歧' },
  { id: 'trader', label: '交易员', hint: '形成可执行交易方案' },
  { id: 'risk_debate', label: '风控辩论', hint: '激进/中性/保守三方评估风险' },
  { id: 'decision', label: '最终决策', hint: '输出 BUY / SELL / HOLD 建议' },
] as const

/** Rough ETA from progress percentage (assumes ~10 min total for live run). */
export function estimateEtaMinutes(progressPct: number): string {
  if (progressPct >= 100) return '即将完成'
  if (progressPct <= 0) return '约 8–15 分钟'
  const remaining = Math.max(1, Math.round(((100 - progressPct) / 100) * 12))
  return `约 ${remaining} 分钟`
}

export type PhaseStatus = 'pending' | 'running' | 'completed' | 'failed'

export function derivePhaseStates(
  events: { type: string; phase_id?: string; status?: string }[],
  options?: { failed?: boolean },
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
    else if (ev.status === 'failed') states[id] = 'failed'
    else if (ev.status === 'running') states[id] = 'running'
  }
  if (options?.failed) {
    let marked = false
    for (const p of ANALYSIS_PHASES) {
      if (states[p.id] === 'running') {
        states[p.id] = 'failed'
        marked = true
      } else if (!marked && states[p.id] === 'pending') {
        break
      }
    }
  }
  return states
}
