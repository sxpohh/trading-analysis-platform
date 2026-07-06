type ReportViewerProps = {
  ticker: string
  report: string
  onReset: () => void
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

export function ReportViewer({ ticker, report, onReset }: ReportViewerProps) {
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

      <article
        className="report-content"
        dangerouslySetInnerHTML={{ __html: renderMarkdown(report) }}
      />
    </section>
  )
}
