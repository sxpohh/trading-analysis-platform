import { buildExportBasename, buildExportJson } from '../utils/exportReport'
import { downloadText } from '../utils/download'
import type { ReportData, UserVerdict } from '../types/api'

type ReportExportMenuProps = {
  jobId: string
  ticker: string
  tradeDate?: string | null
  markdown: string
  data?: ReportData | null
  verdict?: UserVerdict | null
}

export function ReportExportMenu({
  jobId,
  ticker,
  tradeDate,
  markdown,
  data,
  verdict,
}: ReportExportMenuProps) {
  const base = buildExportBasename(ticker, tradeDate, jobId)

  const exportMarkdown = () => {
    downloadText(`${base}.md`, markdown, 'text/markdown;charset=utf-8')
  }

  const exportJson = () => {
    const json = buildExportJson(jobId, ticker, data, verdict)
    downloadText(`${base}.json`, json, 'application/json;charset=utf-8')
  }

  return (
    <div className="export-menu" role="group" aria-label="导出报告">
      <button type="button" className="btn-ghost" onClick={exportMarkdown}>
        导出 MD
      </button>
      <button type="button" className="btn-ghost" onClick={exportJson}>
        导出 JSON
      </button>
    </div>
  )
}
