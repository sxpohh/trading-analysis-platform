import type { ReportData, UserVerdict } from '../types/api'

export function buildExportBasename(ticker: string, date: string | null | undefined, jobId: string): string {
  const safeTicker = ticker.replace(/[^\w.-]+/g, '_') || 'report'
  const safeDate = (date ?? 'unknown-date').replace(/[^\d-]/g, '')
  return `${safeTicker}_${safeDate}_${jobId.slice(0, 8)}`
}

export function buildExportJson(
  jobId: string,
  ticker: string,
  reportData: ReportData | null | undefined,
  verdict: UserVerdict | null | undefined,
): string {
  const payload = {
    exported_at: new Date().toISOString(),
    job_id: jobId,
    ticker,
    verdict: verdict ?? null,
    report: reportData ?? null,
  }
  return JSON.stringify(payload, null, 2)
}
