import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addToWatchlist, fetchReport, saveVerdict } from '@/api/client'
import { ReportSkeleton } from '@/components/ReportSkeleton'
import { ReportViewer } from '@/components/ReportViewer'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { ReportData, ReportMeta, UserVerdict } from '@/types/api'

export function ReportPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [ticker, setTicker] = useState('')
  const [report, setReport] = useState<string | null>(null)
  const [reportMeta, setReportMeta] = useState<ReportMeta | null>(null)
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [verdict, setVerdict] = useState<UserVerdict | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    if (!jobId) return

    setLoading(true)
    fetchReport(jobId)
      .then((data) => {
        if (data.report) {
          setReport(data.report)
          setReportMeta(data.data?.meta ?? null)
          setReportData(data.data ?? null)
          setVerdict(data.verdict ?? null)
          setTicker(data.data?.meta?.ticker ?? '')
        } else if (data.status === 'failed') {
          setErrorMessage(data.error ?? '分析失败')
        } else {
          setErrorMessage('报告尚未生成，可能仍在分析中')
        }
      })
      .catch((err) => {
        setErrorMessage(err instanceof Error ? err.message : '加载报告失败')
      })
      .finally(() => setLoading(false))
  }, [jobId])

  if (!jobId) return null

  if (loading) {
    return <ReportSkeleton />
  }

  if (errorMessage || !report) {
    return (
      <Card>
        <CardContent className="flex flex-col items-start gap-4 py-8">
          <p className="text-sm text-muted-foreground">{errorMessage ?? '暂无报告'}</p>
          <Button variant="outline" onClick={() => navigate('/')}>
            返回首页
          </Button>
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
