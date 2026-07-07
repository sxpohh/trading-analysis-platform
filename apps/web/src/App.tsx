import { useCallback, useEffect, useState } from 'react'
import { checkApiHealth, fetchReport, startAnalysis, subscribeToStream } from './api/client'
import { AgentProgress } from './components/AgentProgress'
import { Home } from './components/Home'
import { ReportViewer } from './components/ReportViewer'
import type { AgentEvent, AppView, ReportData, ReportMeta } from './types/api'
import './App.css'

function App() {
  const [view, setView] = useState<AppView>('home')
  const [loading, setLoading] = useState(false)
  const [ticker, setTicker] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'running' | 'done' | 'error'>('connecting')
  const [report, setReport] = useState<string | null>(null)
  const [reportMeta, setReportMeta] = useState<ReportMeta | null>(null)
  const [reportData, setReportData] = useState<ReportData | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [apiReady, setApiReady] = useState<boolean | null>(null)

  useEffect(() => {
    checkApiHealth().then(setApiReady)
  }, [])

  const handleStart = useCallback(async (t: string, date: string) => {
    setLoading(true)
    setErrorMessage(null)
    setTicker(t)
    setEvents([])
    setReport(null)
    setReportMeta(null)
    setReportData(null)
    setStreamStatus('connecting')

    try {
      const healthy = await checkApiHealth()
      if (!healthy) {
        throw new Error(
          '交易分析 API 未启动或端口不对。请在 apps/api 运行：uvicorn main:app --host 127.0.0.1 --port 8001',
        )
      }
      const res = await startAnalysis(t, date)
      setJobId(res.job_id)
      setView('progress')
    } catch (err) {
      const msg = err instanceof Error ? err.message : '分析启动失败'
      console.error(err)
      setErrorMessage(msg)
      setStreamStatus('error')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!jobId || view !== 'progress') return

    setStreamStatus('running')
    const unsubscribe = subscribeToStream(
      jobId,
      (ev) => {
        setEvents((prev) => {
          const last = prev[prev.length - 1]
          if (
            last &&
            last.type === ev.type &&
            last.agent === ev.agent &&
            last.message === ev.message
          ) {
            return prev
          }
          return [...prev, ev]
        })
        if (ev.type === 'error') {
          setErrorMessage(ev.message)
          setStreamStatus('error')
        }
      },
      async () => {
        setStreamStatus('done')
        try {
          const data = await fetchReport(jobId)
          if (data.report) {
            setReport(data.report)
            setReportMeta(data.data?.meta ?? null)
            setReportData(data.data ?? null)
            setView('report')
          } else if (data.status === 'failed') {
            setErrorMessage('分析失败，请查看事件日志')
            setStreamStatus('error')
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : '获取报告失败'
          setErrorMessage(msg)
          setStreamStatus('error')
        }
      },
      () => {
        setErrorMessage('SSE 连接中断，请确认 API 在 8001 端口运行')
        setStreamStatus('error')
      },
    )

    return unsubscribe
  }, [jobId, view])

  const handleReset = () => {
    setView('home')
    setJobId(null)
    setEvents([])
    setReport(null)
    setReportMeta(null)
    setReportData(null)
    setTicker('')
    setErrorMessage(null)
    setStreamStatus('connecting')
  }

  return (
    <div className="app">
      <nav className="topbar" aria-label="主导航">
        <div className="topbar-brand">
          <span className="logo">TradingAgents</span>
          <span className="logo-sub">智能投研</span>
        </div>
        {apiReady === false && <span className="api-warning">API 未连接 :8001</span>}
        {apiReady === true && <span className="api-ok">API 已连接</span>}
      </nav>

      {errorMessage && view === 'home' && (
        <div className="error-banner" role="alert">
          {errorMessage}
        </div>
      )}

      <main className="main">
        {view === 'home' && <Home onStart={handleStart} loading={loading} />}
        {view === 'progress' && (
          <AgentProgress
            ticker={ticker}
            events={events}
            status={streamStatus}
            errorMessage={errorMessage}
            onBack={handleReset}
          />
        )}
        {view === 'report' && report && (
          <ReportViewer
            ticker={ticker}
            report={report}
            meta={reportMeta}
            data={reportData}
            onReset={handleReset}
          />
        )}
      </main>

      <footer className="footer">
        <span>A股 · 港股 · 美股</span>
        <span>API :8001</span>
      </footer>
    </div>
  )
}

export default App
