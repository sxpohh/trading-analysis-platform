import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchApiHealth, startAnalysis } from '../api/client'
import { storePreset } from '@/lib/analysis-preset'
import { acknowledgeEthics, needsEthicsDisclaimer } from '../utils/ethics'
import { prefetchNotificationPermission } from '../utils/notifications'
import type { AnalysisPreset } from '../types/api'

export function useLaunchAnalysis() {
  const navigate = useNavigate()
  const [ethicsOpen, setEthicsOpen] = useState(false)
  const [launching, setLaunching] = useState(false)
  const pending = useRef<(() => Promise<void>) | null>(null)

  const runGated = async (action: () => Promise<void>) => {
    const health = await fetchApiHealth()
    if (!health.ok) {
      throw new Error('API 未连接')
    }
    if (needsEthicsDisclaimer(health.mode)) {
      pending.current = action
      setEthicsOpen(true)
      return
    }
    setLaunching(true)
    try {
      await action()
    } finally {
      setLaunching(false)
    }
  }

  const launch = async (ticker: string, date: string, preset: AnalysisPreset) => {
    storePreset(preset)
    await runGated(async () => {
      const res = await startAnalysis(ticker, date, preset)
      void prefetchNotificationPermission()
      navigate(`/run/${res.job_id}`, { state: { ticker: res.ticker, date: res.date } })
    })
  }

  const confirmEthics = async () => {
    acknowledgeEthics()
    setEthicsOpen(false)
    if (!pending.current) return
    const action = pending.current
    pending.current = null
    setLaunching(true)
    try {
      await action()
    } finally {
      setLaunching(false)
    }
  }

  const cancelEthics = () => {
    setEthicsOpen(false)
    pending.current = null
  }

  return { launch, runGated, launching, ethicsOpen, confirmEthics, cancelEthics }
}
