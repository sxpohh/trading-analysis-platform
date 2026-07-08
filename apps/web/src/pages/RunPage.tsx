import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { fetchJob, fetchJobEvents, fetchReport, subscribeToStream } from '@/api/client'
import { AgentProgress, type RunDisplayStatus } from '@/components/AgentProgress'
import { Button } from '@/components/ui/button'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import { resetRunPageTitle } from '@/lib/run-page-meta'
import type { AgentEvent, JobSummary } from '@/types/api'
import { humanizeError } from '@/utils/errors'
import {
  getNotificationPermission,
  isNotificationSupported,
  notifyAnalysisComplete,
} from '@/utils/notifications'

type RunLocationState = { ticker?: string; date?: string }

function mapJobStatus(status: string): RunDisplayStatus {
  if (status === 'queued') return 'queued'
  if (status === 'pending' || status === 'running') return 'running'
  if (status === 'completed') return 'done'
  if (status === 'failed') return 'error'
  return 'connecting'
}

function NotificationBanner() {
  const [permission, setPermission] = useState(getNotificationPermission())

  if (!isNotificationSupported()) return null
  if (permission === 'granted') return null

  if (permission === 'denied') {
    return (
      <div className="rounded-lg border border-border/60 bg-secondary/30 px-4 py-3 text-sm text-muted-foreground">
        浏览器通知已被拒绝。分析完成后请手动刷新本页，或从
        <Button variant="link" size="sm" className="h-auto px-1" render={<Link to="/queue" />}>
          任务队列
        </Button>
        查看结果。
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <span>开启通知后，分析完成时即使关闭本页也能收到提醒。</span>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          const NotificationApi = window.Notification
          const next = await NotificationApi.requestPermission()
          setPermission(next)
        }}
      >
        开启通知
      </Button>
    </div>
  )
}

export function RunPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const location = useLocation()
  const navState = (location.state ?? {}) as RunLocationState
  const [job, setJob] = useState<JobSummary | null>(null)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [streamStatus, setStreamStatus] = useState<RunDisplayStatus>('connecting')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pollFallback, setPollFallback] = useState(false)
  const [streamEnabled, setStreamEnabled] = useState(false)
  const completeHandled = useRef(false)
  const streamGen = useRef(0)

  const displayTicker = job?.ticker || navState.ticker || (jobId ? jobId.slice(0, 8) : '—')

  const appendEvent = useCallback((ev: AgentEvent) => {
    setEvents((prev) => {
      const last = prev[prev.length - 1]
      if (
        last &&
        last.type === ev.type &&
        last.agent === ev.agent &&
        last.message === ev.message &&
        last.phase_id === ev.phase_id
      ) {
        return prev
      }
      return [...prev, ev]
    })
  }, [])

  const loadStoredEvents = useCallback(async (id: string) => {
    try {
      const { events: stored } = await fetchJobEvents(id)
      if (stored.length > 0) setEvents(stored)
    } catch {
      /* optional */
    }
  }, [])

  const handleTerminalJob = useCallback(
    async (row: JobSummary) => {
      if (completeHandled.current) return
      if (row.status === 'completed') {
        completeHandled.current = true
        setStreamStatus('done')
        try {
          const data = await fetchReport(row.id)
          notifyAnalysisComplete({
            ticker: data.data?.meta?.ticker ?? row.ticker,
            jobId: row.id,
            signal: data.data?.decision?.signal,
            status: 'completed',
          })
          if (data.report) {
            navigate(`/report/${row.id}`, { replace: true })
            return
          }
          setErrorMessage(humanizeError('报告尚未生成'))
          setStreamStatus('error')
        } catch (err) {
          const msg = err instanceof Error ? err.message : '获取报告失败'
          setErrorMessage(humanizeError(msg))
          setStreamStatus('error')
        }
        return
      }
      if (row.status === 'failed') {
        completeHandled.current = true
        setStreamStatus('error')
        setErrorMessage(humanizeError(row.error || '该任务已失败'))
        void loadStoredEvents(row.id)
        notifyAnalysisComplete({
          ticker: row.ticker,
          jobId: row.id,
          status: 'failed',
        })
      }
    },
    [navigate, loadStoredEvents],
  )

  useEffect(() => {
    if (!jobId) return
    completeHandled.current = false
    streamGen.current += 1
    setJob(null)
    setEvents([])
    setErrorMessage(null)
    setPollFallback(false)
    setStreamEnabled(false)
    setStreamStatus('connecting')
    resetRunPageTitle()

    fetchJob(jobId)
      .then((row) => {
        setJob(row)
        if (row.status === 'completed') {
          void handleTerminalJob(row)
          return
        }
        if (row.status === 'failed') {
          setStreamStatus('error')
          setErrorMessage(humanizeError(row.error || '该任务已失败'))
          void loadStoredEvents(jobId)
          return
        }
        setStreamStatus(mapJobStatus(row.status))
        setStreamEnabled(true)
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : '找不到该分析任务'
        setStreamStatus('error')
        setErrorMessage(humanizeError(msg))
      })

    return () => resetRunPageTitle()
  }, [jobId, handleTerminalJob, loadStoredEvents])

  useEffect(() => {
    if (!jobId || !streamEnabled) return

    const gen = streamGen.current

    const unsubscribe = subscribeToStream(
      jobId,
      (ev) => {
        if (gen !== streamGen.current) return
        appendEvent(ev)
        if (ev.type === 'error') {
          setErrorMessage(humanizeError(ev.message))
          setStreamStatus('error')
        }
      },
      () => {
        if (gen !== streamGen.current || completeHandled.current) return
        void fetchJob(jobId).then((row) => {
          setJob(row)
          void handleTerminalJob(row)
        })
      },
      () => {
        if (gen !== streamGen.current || completeHandled.current) return
        setPollFallback(true)
        void loadStoredEvents(jobId)
      },
    )

    return unsubscribe
  }, [jobId, streamEnabled, appendEvent, handleTerminalJob])

  const pollJob = useCallback(() => {
    if (!jobId || completeHandled.current) return
    fetchJob(jobId)
      .then((row) => {
        setJob(row)
        if (row.status === 'completed' || row.status === 'failed') {
          void handleTerminalJob(row)
        } else {
          setStreamStatus(mapJobStatus(row.status))
          if (pollFallback) void loadStoredEvents(jobId)
        }
      })
      .catch(() => {
        /* keep last known state */
      })
  }, [jobId, handleTerminalJob, pollFallback, loadStoredEvents])

  useIntervalWhenVisible(pollJob, pollFallback ? 3000 : null)

  if (!jobId) return null

  const showNotifyBanner =
    streamStatus === 'running' || streamStatus === 'queued' || streamStatus === 'connecting'

  return (
    <AgentProgress
      ticker={displayTicker}
      tradeDate={job?.trade_date ?? navState.date}
      events={events}
      status={streamStatus}
      errorMessage={errorMessage}
      onBack={() => navigate('/')}
      notificationBanner={showNotifyBanner ? <NotificationBanner /> : undefined}
    />
  )
}
