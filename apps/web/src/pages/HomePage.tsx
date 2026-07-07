import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchWatchlist } from '@/api/client'
import { EthicsDisclaimer } from '@/components/EthicsDisclaimer'
import { Home } from '@/components/Home'
import { useLaunchAnalysis } from '@/hooks/useLaunchAnalysis'
import { humanizeError } from '@/utils/errors'
import type { AnalysisPreset, WatchlistItem } from '@/types/api'

export function HomePage() {
  const [searchParams] = useSearchParams()
  const tickerFromQuery = searchParams.get('ticker') ?? undefined
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const { launch, launching, ethicsOpen, confirmEthics, cancelEthics } = useLaunchAnalysis()

  useEffect(() => {
    fetchWatchlist()
      .then((res) => setWatchlist(res.items))
      .catch(() => setWatchlist([]))
  }, [])

  const handleStart = async (ticker: string, date: string, preset: AnalysisPreset) => {
    setErrorMessage(null)
    try {
      await launch(ticker, date, preset)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '分析启动失败'
      console.error(err)
      setErrorMessage(humanizeError(msg))
    }
  }

  return (
    <div className="space-y-6">
      {errorMessage && (
        <div
          className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive shadow-[0_8px_8px_rgba(0,0,0,0.3)]"
          role="alert"
        >
          {errorMessage}
        </div>
      )}
      <Home
        onStart={handleStart}
        loading={launching}
        watchlist={watchlist}
        initialTicker={tickerFromQuery}
      />
      <EthicsDisclaimer open={ethicsOpen} onConfirm={confirmEthics} onCancel={cancelEthics} />
    </div>
  )
}
