import { buildExportBasename, buildExportJson } from '../utils/exportReport'
import { exportDebateTimelinePng } from '../utils/exportDebatePng'
import { hasDebateExportContent } from '../utils/debateExport'
import { downloadText } from '../utils/download'
import type { ReportData, ReportSection, UserVerdict } from '../types/api'

type ReportExportMenuProps = {
  jobId: string
  ticker: string
  tradeDate?: string | null
  markdown: string
  data?: ReportData | null
  verdict?: UserVerdict | null
  investmentDebate?: ReportSection
  riskDebate?: ReportSection
}

export function ReportExportMenu({
  jobId,
  ticker,
  tradeDate,
  markdown,
  data,
  verdict,
  investmentDebate,
  riskDebate,
}: ReportExportMenuProps) {
  const base = buildExportBasename(ticker, tradeDate, jobId)
  const canExportDebate = hasDebateExportContent(investmentDebate, riskDebate)

  const exportMarkdown = () => {
    downloadText(`${base}.md`, markdown, 'text/markdown;charset=utf-8')
  }

  const exportJson = () => {
    const json = buildExportJson(jobId, ticker, data, verdict)
    downloadText(`${base}.json`, json, 'application/json;charset=utf-8')
  }

  const exportDebatePng = () => {
    exportDebateTimelinePng({
      basename: base,
      ticker,
      tradeDate,
      investment: investmentDebate,
      risk: riskDebate,
    })
  }

  return (
    <div className="export-menu" role="group" aria-label="导出报告">
      <button type="button" className="btn-ghost" onClick={exportMarkdown}>
        导出 MD
      </button>
      <button type="button" className="btn-ghost" onClick={exportJson}>
        导出 JSON
      </button>
      <button
        type="button"
        className="btn-ghost"
        onClick={exportDebatePng}
        disabled={!canExportDebate}
        title={canExportDebate ? '导出辩论时间线 PNG' : '暂无辩论内容'}
      >
        辩论 PNG
      </button>
    </div>
  )
}
