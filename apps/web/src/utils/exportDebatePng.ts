import type { ReportSection } from '../types/api'
import { buildDebateExportBubbles } from './debateExport'
import { downloadBlob } from './download'

const WIDTH = 800
const PADDING = 32
const BODY_FONT = '14px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
const ROLE_FONT = 'bold 11px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
const SECTION_FONT = 'bold 16px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
const HEADER_FONT = 'bold 20px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
const FOOTER_FONT = '11px "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif'
const LINE_HEIGHT = 22
const BUBBLE_GAP = 14
const SECTION_GAP = 20

const COLORS = {
  bg: '#f8fafc',
  title: '#0f172a',
  muted: '#64748b',
  body: '#334155',
  border: '#e2e8f0',
  surface: '#ffffff',
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = []
  let line = ''

  for (const char of text) {
    const candidate = line + char
    if (ctx.measureText(candidate).width > maxWidth && line) {
      lines.push(line)
      line = char
    } else {
      line = candidate
    }
  }

  if (line) lines.push(line)
  return lines.length ? lines : ['']
}

function bubbleHeight(
  ctx: CanvasRenderingContext2D,
  bubble: { role: string; text: string },
  contentWidth: number,
): number {
  ctx.font = ROLE_FONT
  const roleHeight = 18
  ctx.font = BODY_FONT
  const lines = wrapText(ctx, bubble.text, contentWidth - 24)
  return 16 + roleHeight + lines.length * LINE_HEIGHT + 16
}

function measureHeight(
  ctx: CanvasRenderingContext2D,
  ticker: string,
  tradeDate: string | null | undefined,
  investment: ReturnType<typeof buildDebateExportBubbles>['investment'],
  risk: ReturnType<typeof buildDebateExportBubbles>['risk'],
): number {
  const contentWidth = WIDTH - PADDING * 2
  let y = PADDING

  ctx.font = HEADER_FONT
  y += 28 + 8
  ctx.font = FOOTER_FONT
  const subtitle = `${tradeDate ?? '—'} · 辩论时间线导出`
  y += 16 + SECTION_GAP

  const measureSection = (_title: string, bubbles: typeof investment) => {
    if (!bubbles.length) return
    ctx.font = SECTION_FONT
    y += 22 + 10
    for (const bubble of bubbles) {
      y += bubbleHeight(ctx, bubble, contentWidth) + BUBBLE_GAP
    }
    y += SECTION_GAP - BUBBLE_GAP
  }

  measureSection('多空辩论', investment)
  measureSection('风控辩论', risk)

  ctx.font = FOOTER_FONT
  y += 24
  void ticker
  void subtitle
  return y + PADDING
}

function paintBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  bubble: { role: string; text: string; accent: string },
): number {
  ctx.font = BODY_FONT
  const lines = wrapText(ctx, bubble.text, width - 24)
  const blockHeight = 16 + 18 + lines.length * LINE_HEIGHT + 16

  ctx.fillStyle = COLORS.surface
  ctx.strokeStyle = COLORS.border
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.roundRect(x, y, width, blockHeight, 8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = bubble.accent
  ctx.fillRect(x, y, 4, blockHeight)

  ctx.font = ROLE_FONT
  ctx.fillStyle = COLORS.muted
  ctx.fillText(bubble.role, x + 16, y + 20)

  ctx.font = BODY_FONT
  ctx.fillStyle = COLORS.body
  let lineY = y + 40
  for (const line of lines) {
    ctx.fillText(line, x + 16, lineY)
    lineY += LINE_HEIGHT
  }

  return blockHeight
}

function renderDebateCanvas(
  ticker: string,
  tradeDate: string | null | undefined,
  investment: ReturnType<typeof buildDebateExportBubbles>['investment'],
  risk: ReturnType<typeof buildDebateExportBubbles>['risk'],
): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('无法创建画布')
  }

  const height = measureHeight(ctx, ticker, tradeDate, investment, risk)
  canvas.width = WIDTH
  canvas.height = height

  ctx.fillStyle = COLORS.bg
  ctx.fillRect(0, 0, WIDTH, height)

  const contentWidth = WIDTH - PADDING * 2
  let y = PADDING

  ctx.font = HEADER_FONT
  ctx.fillStyle = COLORS.title
  ctx.fillText(`${ticker} · 辩论时间线`, PADDING, y + 22)
  y += 28

  ctx.font = FOOTER_FONT
  ctx.fillStyle = COLORS.muted
  ctx.fillText(`${tradeDate ?? '—'} · 仅供研究，不构成投资建议`, PADDING, y + 12)
  y += 16 + SECTION_GAP

  const paintSection = (title: string, bubbles: typeof investment) => {
    if (!bubbles.length) return
    ctx.font = SECTION_FONT
    ctx.fillStyle = COLORS.title
    ctx.fillText(title, PADDING, y + 16)
    y += 22 + 10

    for (const bubble of bubbles) {
      const blockHeight = paintBubble(ctx, PADDING, y, contentWidth, bubble)
      y += blockHeight + BUBBLE_GAP
    }
    y += SECTION_GAP - BUBBLE_GAP
  }

  paintSection('多空辩论', investment)
  paintSection('风控辩论', risk)

  return canvas
}

export function exportDebateTimelinePng(opts: {
  basename: string
  ticker: string
  tradeDate?: string | null
  investment?: ReportSection
  risk?: ReportSection
}): void {
  const { investment, risk } = buildDebateExportBubbles(opts.investment, opts.risk)
  if (!investment.length && !risk.length) {
    throw new Error('暂无辩论内容可导出')
  }

  const canvas = renderDebateCanvas(opts.ticker, opts.tradeDate, investment, risk)
  canvas.toBlob((blob) => {
    if (!blob) {
      throw new Error('PNG 生成失败')
    }
    downloadBlob(`${opts.basename}_debate.png`, blob)
  }, 'image/png')
}
