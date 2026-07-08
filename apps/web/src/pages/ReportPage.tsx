import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { addToWatchlist, fetchJob, fetchReport, saveVerdict } from '@/api/client'
import { ReportSkeleton } from '@/components/ReportSkeleton'
import { ReportViewer } from '@/components/ReportViewer'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { analyzeRetryHref } from '@/lib/job-routes'
import type { ReportData, ReportMeta, UserVerdict } from '@/types/api'
import { humanizeError } from '@/utils/errors'

export function ReportPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [ticker, setTicker] = useState('')
  const [tradeDate, setTradeDate] = useState<string | undefined>()
  const [report, setReport] = useState<string | null>(null)
  const [reportMeta, setReportMeta] = useState<ReportMeta | null>(null)
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [verdict, setVerdict] = useState<UserVerdict | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!jobId) return
    document.title = '加载报告… · TradingAgents'
    setLoading(true)
    fetchJob(jobId)
      .then((job) => {
        if (job.status === 'running' || job.status === 'pending' || job.status === 'queued') {
          navigate(`/run/${jobId}`, { replace: true })
          return null
        }
        return fetchReport(jobId)
      })
      .then((data) => {
        if (!data) return
        if (data.report) {
          setReport(data.report)
          setReportMeta(data.data?.meta ?? null)
          setReportData(data.data ?? null)
          setVerdict(data.verdict ?? null)
          setTicker(data.data?.meta?.ticker ?? '')
          setTradeDate(data.data?.meta?.date)
        } else if (data.status === 'failed') {
          navigate(`/run/${jobId}`, { replace: true })
        } else {
          setErrorMessage('报告尚未生成，可能仍在分析中')
        }
      })
      .catch((err) => {
        setErrorMessage(humanizeError(err instanceof Error ? err.message : '加载报告失败'))
      })
      .finally(() => setLoading(false))
  }, [jobId, navigate])

  if (!jobId) return null

  if (loading) {
    return <ReportSkeleton />
  }

  if (errorMessage || !report) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-8">
          <p className="text-sm text-destructive" role="alert">
            {humanizeError(errorMessage ?? '暂无报告')}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => navigate('/')}>
              返回工作台
            </Button>
            {ticker && (
              <Button render={<Link to={analyzeRetryHref(ticker, tradeDate)} />}>
                重新分析
              </Button>
            )}
            <Button variant="link" render={<Link to={`/run/${jobId}`} />}>
              查看任务进度
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <ReportViewer
      jobId={jobId}
      ticker={ticker || '—'}
      report={report}
      meta={reportMeta}
      data={reportData}
      tradeDate={reportMeta?.date ?? reportData?.meta?.date}
      verdict={verdict}
      onReset={() => navigate('/')}
      onAddWatchlist={() => addToWatchlist(ticker)}
      onSaveVerdict={(v, n) =>
        saveVerdict(jobId, v, n).then(() =>
          setVerdict({ job_id: jobId, verdict: v, note: n || null }),
        )
      }
    />
  )
}
