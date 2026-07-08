import { describe, expect, it } from 'vitest'
import { parseCsvTable, parseNewsItems, parseToolOutput } from './tool-output-parser'

const SAMPLE_NEWS = `## 002463.SZ News from 2026-06-23 to 2026-07-07

### 7月2日沪电股份龙虎榜
来源: [富途牛牛](https://example.com/news/1)
2026-07-02 16:27

### 沪电股份涨停分析
来源: [qq.com](https://example.com/news/2)
2026-07-01 10:00`

const SAMPLE_CSV = `# Dividends and splits for 002463.SZ
# Data retrieved on: 2026-07-07

## dividends
Date,dividends
2026-05-08 09:30:00,0.5`

describe('tool-output-parser', () => {
  it('parses news items from ### sections', () => {
    const items = parseNewsItems(SAMPLE_NEWS)
    expect(items).toHaveLength(2)
    expect(items[0].title).toContain('龙虎榜')
    expect(items[0].source).toBe('富途牛牛')
    expect(items[0].url).toContain('example.com')
  })

  it('parses CSV table blocks', () => {
    const table = parseCsvTable(SAMPLE_CSV)
    expect(table?.columns).toEqual(['Date', 'dividends'])
    expect(table?.rows).toHaveLength(1)
    expect(table?.rows[0][1]).toBe('0.5')
  })

  it('classifies news output', () => {
    const parsed = parseToolOutput(SAMPLE_NEWS)
    expect(parsed.kind).toBe('news')
    if (parsed.kind === 'news') {
      expect(parsed.summary).toBe('已拉取 2 条新闻')
    }
  })

  it('classifies dividend table output', () => {
    const parsed = parseToolOutput(SAMPLE_CSV)
    expect(parsed.kind).toBe('table')
    if (parsed.kind === 'table') {
      expect(parsed.summary).toBe('已获取分红数据')
    }
  })

  it('falls back to markdown summary for unknown text', () => {
    const parsed = parseToolOutput('plain log line without structure')
    expect(parsed.kind).toBe('markdown')
    expect(parsed.summary).toContain('plain log')
  })
})
