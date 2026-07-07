import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { fetchJob, fetchReport, subscribeToStream } from '../api/client'
import { AgentProgress } from '../components/AgentProgress'
import { notifyAnalysisComplete, prefetchNotificationPermission } from '../utils/notifications'
import type { AgentEvent } from '../types/api'

export function RunPage() {
  const { jobId } = useParams<{ jobId: string }>()
  const navigate = useNavigate()
  const [ticker, setTicker] = useState('')
  const [canStream, setCanStream] = useState(false)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [streamStatus, setStreamStatus] = useState<'connecting' | 'running' | 'done' | 'error'>(
    'connecting',
  )
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const subscribed = useRef(false)

  useEffect(() => {
    if (!jobId) return

    fetchJob(jobId)
      .then((job) => {
        setTicker(job.ticker)
        if (job.status === 'completed') {
          navigate(`/report/${jobId}`, { replace: true })
        } else if (job.status === 'failed') {
          setStreamStatus('error')
          setErrorMessage('该任务已失败')
        } else {
          setCanStream(true)
          void prefetchNotificationPermission()
        }
      })
      .catch(() => {
        setStreamStatus('error')
        setErrorMessage('找不到该分析任务')
      })
  }, [jobId, navigate])

  useEffect(() => {
    if (!jobId || !canStream || subscribed.current) return

    subscribed.current = true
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
          notifyAnalysisComplete({
            ticker: data.data?.meta?.ticker ?? ticker,
            jobId,
            signal: data.data?.decision?.signal,
          })
          if (data.report) {
            navigate(`/report/${jobId}`, { replace: true })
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
        setErrorMessage('SSE 连接中断，请稍后重试')
        setStreamStatus('error')
      },
    )

    return () => {
      subscribed.current = false
      unsubscribe()
    }
  }, [jobId, navigate, canStream])

  if (!jobId) return null

  return (
    <AgentProgress
      ticker={ticker || jobId.slice(0, 8)}
      events={events}
      status={streamStatus}
      errorMessage={errorMessage}
      onBack={() => navigate('/')}
    />
  )
}
