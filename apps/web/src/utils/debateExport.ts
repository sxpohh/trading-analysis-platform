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

function debateText(text: string | undefined, max: number, clip: boolean): string | null {
  if (!text?.trim()) return null
  const trimmed = text.trim()
  if (!clip) return trimmed
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed
}

export function hasDebateExportContent(
  investment?: ReportSection,
  risk?: ReportSection,
): boolean {
  return Boolean(
    investment?.bull?.trim() ||
      investment?.bear?.trim() ||
      investment?.judge?.trim() ||
      risk?.history?.trim() ||
      risk?.aggressive?.trim() ||
      risk?.neutral?.trim() ||
      risk?.conservative?.trim(),
  )
}

export function buildDebateExportBubbles(
  investment?: ReportSection,
  risk?: ReportSection,
  options?: { clip?: boolean },
): { investment: DebateExportBubble[]; risk: DebateExportBubble[] } {
  const clip = options?.clip ?? true
  const investmentBubbles: DebateExportBubble[] = []
  const bull = debateText(investment?.bull, 280, clip)
  const bear = debateText(investment?.bear, 280, clip)
  const judge = debateText(investment?.judge, 280, clip)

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
  const riskHistory = debateText(risk?.history, 400, clip)
  const aggressive = debateText(risk?.aggressive, 280, clip)
  const neutral = debateText(risk?.neutral, 280, clip)
  const conservative = debateText(risk?.conservative, 280, clip)

  if (aggressive) {
    riskBubbles.push({ role: '激进风控', text: aggressive, accent: DEBATE_ACCENTS.risk })
  }
  if (neutral) {
    riskBubbles.push({ role: '中性风控', text: neutral, accent: DEBATE_ACCENTS.risk })
  }
  if (conservative) {
    riskBubbles.push({ role: '保守风控', text: conservative, accent: DEBATE_ACCENTS.risk })
  }
  if (riskHistory) {
    riskBubbles.push({ role: '风控合议', text: riskHistory, accent: DEBATE_ACCENTS.risk })
  }

  return { investment: investmentBubbles, risk: riskBubbles }
}
