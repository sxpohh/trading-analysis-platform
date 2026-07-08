/** Light post-processing for LLM markdown numbers (R-015). */

export function formatMarkdownNumbers(content: string): string {
  return content.replace(/\b(\d+\.\d{5,})\b/g, (match) => {
    const n = Number(match)
    if (Number.isNaN(n)) return match
    if (Math.abs(n) >= 1000) return n.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    return n.toFixed(Math.abs(n) < 1 ? 4 : 2)
  })
}
