import { Download, Image, MoreHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { buildExportBasename, buildExportJson } from '@/utils/exportReport'
import { exportDebateTimelinePng } from '@/utils/exportDebatePng'
import { hasDebateExportContent } from '@/utils/debateExport'
import { downloadText } from '@/utils/download'
import type { ReportData, ReportSection, UserVerdict } from '@/types/api'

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
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant="outline" size="sm" aria-label="导出报告">
            <Download />
            导出
          </Button>
        }
      />
      <DropdownMenuContent align="start">
        <DropdownMenuItem onClick={exportMarkdown}>
          <Download />
          导出 Markdown
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportJson}>
          <MoreHorizontal />
          导出 JSON
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportDebatePng} disabled={!canExportDebate}>
          <Image />
          辩论 PNG
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
