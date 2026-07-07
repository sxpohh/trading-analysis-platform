import type { ReportMeta } from '../types/api'

type ReportViewerProps = {
  ticker: string
  report: string
  meta?: ReportMeta | null
  onReset: () => void
}

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const total = Math.round(seconds)
  if (total < 60) return `${total} 秒`
  return `${Math.floor(total / 60)} 分 ${total % 60} 秒`
}

function formatTime(iso: string | undefined): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return iso
  }
}

function renderMarkdown(md: string): string {
  return md
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>')
    .replace(/^---$/gim, '<hr />')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hubl])/gm, (line) => (line.trim() ? `<p>${line}</p>` : ''))
}

export function ReportViewer({ ticker, report, meta, onReset }: ReportViewerProps) {
  const isLive = meta?.mode === 'live'

  return (
    <section className="panel report-panel">
      <header className="panel-header">
        <div>
          <p className="eyebrow">Analysis Report</p>
          <h2>{ticker} 分析报告</h2>
        </div>
        <button type="button" className="btn-ghost" onClick={onReset}>
          新分析
        </button>
      </header>

      {meta && (
        <div className="report-meta">
          <div className="meta-item">
            <span className="meta-label">耗时</span>
            <span className="meta-value">{formatDuration(meta.duration_sec)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">完成时间</span>
            <span className="meta-value">{formatTime(meta.created_at)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">模式</span>
            <span className="meta-value">{isLive ? '真实分析' : 'Mock 演示'}</span>
          </div>
          {isLive && (
            <>
              <div className="meta-item">
                <span className="meta-label">LLM</span>
                <span className="meta-value">{meta.provider ?? 'DeepSeek'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">快速模型</span>
                <span className="meta-value">{meta.quick_think_llm ?? '—'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">深度模型</span>
                <span className="meta-value">{meta.deep_think_llm ?? '—'}</span>
              </div>
            </>
          )}
          <div className="meta-item">
            <span className="meta-label">引擎</span>
            <span className="meta-value">{meta.engine ?? 'TradingAgents'}</span>
          </div>
        </div>
      )}

      <article
        className="report-content"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(report) }}
      />
    </section>
  )
}
