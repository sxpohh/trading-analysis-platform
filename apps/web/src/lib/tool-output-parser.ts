/** Parse raw tool output into structured views for the run-page event log. */

export type NewsItem = {
  title: string
  source?: string
  url?: string
  date?: string
}

export type TableData = {
  title?: string
  columns: string[]
  rows: string[][]
}

export type ParsedToolOutput =
  | { kind: 'news'; items: NewsItem[]; summary: string }
  | { kind: 'table'; table: TableData; summary: string }
  | { kind: 'markdown'; content: string; summary: string }

const SUMMARY_OTHER_LEN = 40

function stripMarkdownNoise(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

function otherSummary(text: string): string {
  const plain = stripMarkdownNoise(text)
  if (!plain) return '工具已返回数据'
  return plain.length <= SUMMARY_OTHER_LEN ? plain : `${plain.slice(0, SUMMARY_OTHER_LEN)}…`
}

function tableSummary(text: string, table: TableData): string {
  const blob = `${text} ${table.title ?? ''} ${table.columns.join(' ')}`.toLowerCase()
  if (/dividend|分红/.test(blob)) return '已获取分红数据'
  if (/split|拆股/.test(blob)) return '已获取拆股数据'
  if (/price|行情|ohlc|kline|candle/.test(blob)) return '已获取行情数据'
  const rowCount = table.rows.length
  return rowCount > 0 ? `已获取表格数据（${rowCount} 行）` : '已获取表格数据'
}

export function parseNewsItems(text: string): NewsItem[] {
  const items: NewsItem[] = []
  const chunks = text.split(/\n(?=###\s)/)

  for (const chunk of chunks) {
    const titleMatch = chunk.match(/^###\s+(.+?)(?:\n|$)/m)
    if (!titleMatch) continue

    const title = titleMatch[1].trim()
    const sourceMatch =
      chunk.match(/来源:\s*\[([^\]]+)\]\(([^)]+)\)/) ??
      chunk.match(/Source:\s*\[([^\]]+)\]\(([^)]+)\)/i)
    const dateMatch = chunk.match(
      /(\d{4}-\d{2}-\d{2}(?:\s+\d{2}:\d{2}(?::\d{2})?)?)/,
    )

    items.push({
      title,
      source: sourceMatch?.[1],
      url: sourceMatch?.[2],
      date: dateMatch?.[1],
    })
  }

  return items
}

export function parseCsvTable(text: string): TableData | null {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'))

  let headerIdx = -1
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.includes(',') && !line.startsWith('|')) {
      headerIdx = i
      break
    }
  }
  if (headerIdx === -1) return null

  const columns = lines[headerIdx].split(',').map((c) => c.trim())
  if (columns.length < 2) return null

  const rows = lines
    .slice(headerIdx + 1)
    .filter((l) => l.includes(','))
    .map((l) => l.split(',').map((c) => c.trim()))

  if (rows.length === 0) return null

  const titleLine = text.match(/^##\s+(.+)$/m)
  return {
    title: titleLine?.[1]?.trim(),
    columns,
    rows,
  }
}

export function parseToolOutput(text: string): ParsedToolOutput {
  const trimmed = text.trim()
  if (!trimmed) {
    return { kind: 'markdown', content: '', summary: '工具已返回数据' }
  }

  const newsItems = parseNewsItems(trimmed)
  if (newsItems.length > 0) {
    return {
      kind: 'news',
      items: newsItems,
      summary: `已拉取 ${newsItems.length} 条新闻`,
    }
  }

  const table = parseCsvTable(trimmed)
  if (table) {
    return {
      kind: 'table',
      table,
      summary: tableSummary(trimmed, table),
    }
  }

  return {
    kind: 'markdown',
    content: trimmed,
    summary: otherSummary(trimmed),
  }
}

export function summarizeAssistantMessage(text: string): string {
  return otherSummary(text)
}
