import { useCallback, useEffect, useState } from 'react'
import { fetchReport, startAnalysis, subscribeToStream } from './api/client'
import { AgentProgress } from './components/AgentProgress'
import { Home } from './components/Home'
import { ReportViewer } from './components/ReportViewer'
import type { AgentEvent, AppView } from './types/api'
import './App.css'

function App() {
  const [view, setView] = useState<AppView>('home')
  const [loading, setLoading] = useState(false)
  const [ticker, setTicker] = useState('')
  const [jobId, setJobId] = useState<string | null>(null)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'running' | 'done' | 'error'>('connecting')
  const [report, setReport] = useState<string | null>(null)

  const handleStart = useCallback(async (t: string, date: string) => {
    setLoading(true)
    setTicker(t)
    setEvents([])
    setReport(null)
    setStreamStatus('connecting')

    try {
      const res = await startAnalysis(t, date)
      setJobId(res.job_id)
      setView('progress')
    } catch (err) {
      console.error(err)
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
        setEvents((prev) => [...prev, ev])
      },
      async () => {
        setStreamStatus('done')
        try {
          const data = await fetchReport(jobId)
          if (data.report) {
            setReport(data.report)
            setView('report')
          }
        } catch (err) {
          console.error(err)
        }
      },
      () => setStreamStatus('error'),
    )

    return unsubscribe
  }, [jobId, view])

  const handleReset = () => {
    setView('home')
    setJobId(null)
    setEvents([])
    setReport(null)
    setTicker('')
    setStreamStatus('connecting')
  }

  return (
    <div className="app">
      <nav className="topbar">
        <span className="logo">TradingAgents</span>
        <span className="logo-sub">Web</span>
      </nav>

      <main className="main">
        {view === 'home' && <Home onStart={handleStart} loading={loading} />}
        {view === 'progress' && (
          <AgentProgress ticker={ticker} events={events} status={streamStatus} />
        )}
        {view === 'report' && report && (
          <ReportViewer ticker={ticker} report={report} onReset={handleReset} />
        )}
      </main>

      <footer className="footer">
        <span>A股 · 港股 · 美股</span>
        <span>Phase 1 MVP</span>
      </footer>
    </div>
  )
}

export default App
