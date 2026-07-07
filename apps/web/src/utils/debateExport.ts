import type { ReportSection } from '../types/api'

export const DEBATE_ACCENTS = {
  bull: '#f59e0b',
  bear: '#ef4444',
  judge: '#a855f7',
  risk: '#06b6d4',
} as const

export type DebateExportBubble = {
  role: string
  text: string
  accent: string
}

export function clipDebateText(text: string | undefined, max = 280): string | null {
  if (!text?.trim()) return null
  const trimmed = text.trim()
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed
}

export function hasDebateExportContent(
  investment?: ReportSection,
  risk?: ReportSection,
): boolean {
  return Boolean(
    clipDebateText(investment?.bull) ||
      clipDebateText(investment?.bear) ||
      clipDebateText(investment?.judge) ||
      clipDebateText(risk?.history, 400),
  )
}

export function buildDebateExportBubbles(
  investment?: ReportSection,
  risk?: ReportSection,
): { investment: DebateExportBubble[]; risk: DebateExportBubble[] } {
  const investmentBubbles: DebateExportBubble[] = []
  const bull = clipDebateText(investment?.bull)
  const bear = clipDebateText(investment?.bear)
  const judge = clipDebateText(investment?.judge)
  const riskHistory = clipDebateText(risk?.history, 400)

  if (bull) {
    investmentBubbles.push({ role: '多方 Bull', text: bull, accent: DEBATE_ACCENTS.bull })
  }
  if (bear) {
    investmentBubbles.push({ role: '空方 Bear', text: bear, accent: DEBATE_ACCENTS.bear })
  }
  if (judge) {
    investmentBubbles.push({ role: '研究经理', text: judge, accent: DEBATE_ACCENTS.judge })
  }

  const riskBubbles: DebateExportBubble[] = []
  if (riskHistory) {
    riskBubbles.push({ role: '风控合议', text: riskHistory, accent: DEBATE_ACCENTS.risk })
  }

  return { investment: investmentBubbles, risk: riskBubbles }
}
