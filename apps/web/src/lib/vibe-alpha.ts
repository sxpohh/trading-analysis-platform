export const ZOO_CARDS = [
  {
    id: 'qlib158',
    title: 'Qlib 158',
    description: '微软 Qlib 158 特征库，覆盖动量、波动率、成交量与滚动统计信号。',
    approxCount: 154,
  },
  {
    id: 'alpha101',
    title: 'Kakushadze 101',
    description: 'Kakushadze (2015) 101 个公式化 alpha，短周期截面信号。',
    approxCount: 101,
  },
  {
    id: 'gtja191',
    title: 'GTJA 191',
    description: '国泰君安 191 因子，面向 A 股的技术与微观结构信号。',
    approxCount: 191,
  },
  {
    id: 'academic',
    title: '学术异象',
    description: '价值、动量、质量、低波等长期学术异象精选。',
    approxCount: 6,
  },
] as const

export const UNIVERSE_OPTIONS = [
  { value: 'csi300', label: '沪深 300（A 股）' },
  { value: 'sp500', label: '标普 500（美股）' },
  { value: 'btc-usdt', label: 'BTC-USDT（加密）' },
] as const

export const SORT_OPTIONS = [
  { value: 'ir', label: 'IR（信息比率）' },
  { value: 'ic_mean', label: 'IC 均值' },
  { value: 'ic_positive_ratio', label: 'IC > 0 比例' },
  { value: 'ic_count', label: '样本数' },
] as const

export function fmtAlphaNum(v: unknown, digits = 3): string {
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return n.toFixed(digits)
}

export function metaString(meta: Record<string, unknown>, key: string): string {
  const v = meta[key]
  if (v === undefined || v === null || v === '') return '—'
  if (Array.isArray(v)) return v.join(', ')
  return String(v)
}

export function parseAlphaIds(text: string): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of text.split(/[\s,]+/)) {
    const id = raw.trim()
    if (id && !seen.has(id)) {
      seen.add(id)
      out.push(id)
    }
  }
  return out
}
