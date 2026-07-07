import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkApiHealth, fetchWatchlist, startAnalysis } from '../api/client'
import { Home } from '../components/Home'
import { humanizeError } from '../utils/errors'
import { prefetchNotificationPermission } from '../utils/notifications'
import type { AnalysisPreset, WatchlistItem } from '../types/api'

export function HomePage() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])

  useEffect(() => {
    fetchWatchlist()
      .then((res) => setWatchlist(res.items))
      .catch(() => setWatchlist([]))
  }, [])

  const handleStart = async (ticker: string, date: string, preset: AnalysisPreset) => {
    setLoading(true)
    setErrorMessage(null)

    try {
      const healthy = await checkApiHealth()
      if (!healthy) {
        throw new Error(
          '交易分析 API 未启动或端口不对。请在 apps/api 运行：uvicorn main:app --host 127.0.0.1 --port 8001',
        )
      }
      const res = await startAnalysis(ticker, date, preset)
      void prefetchNotificationPermission()
      navigate(`/run/${res.job_id}`, { state: { ticker: res.ticker, date: res.date } })
    } catch (err) {
      const msg = err instanceof Error ? err.message : '分析启动失败'
      console.error(err)
      setErrorMessage(humanizeError(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {errorMessage && (
        <div className="error-banner page-error" role="alert">
          {errorMessage}
        </div>
      )}
      <Home onStart={handleStart} loading={loading} watchlist={watchlist} />
    </>
  )
}
