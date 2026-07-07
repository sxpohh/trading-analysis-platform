import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { addToWatchlist, fetchReport } from '../api/client'
import { ReportViewer } from '../components/ReportViewer'
import type { ReportData, ReportMeta } from '../types/api'

export function ReportPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [ticker, setTicker] = useState('')
  const [report, setReport] = useState<string | null>(null)
  const [reportMeta, setReportMeta] = useState<ReportMeta | null>(null)
  const [reportData, setReportData] = useState<ReportData | null>(null)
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
    return <p className="empty">加载报告中…</p>
  }

  if (errorMessage || !report) {
    return (
      <section className="panel">
        <p className="empty">{errorMessage ?? '暂无报告'}</p>
        <button type="button" className="btn-ghost" onClick={() => navigate('/')}>
          返回首页
        </button>
      </section>
    )
  }

  return (
    <ReportViewer
      ticker={ticker || '—'}
      report={report}
      meta={reportMeta}
      data={reportData}
      tradeDate={reportMeta?.date ?? reportData?.meta?.date}
      onReset={() => navigate('/')}
      onAddWatchlist={() => addToWatchlist(ticker)}
    />
  )
}
