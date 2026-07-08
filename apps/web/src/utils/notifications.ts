export type AnalysisNotificationOptions = {
  ticker: string
  jobId: string
  signal?: string | null
  status?: 'completed' | 'failed'
}

function getNotificationApi(): typeof Notification | undefined {
  if (typeof window === 'undefined' || !('Notification' in window)) return undefined
  return window.Notification
}

export function isNotificationSupported(): boolean {
  return getNotificationApi() != null
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  const NotificationApi = getNotificationApi()
  if (!NotificationApi) return 'unsupported'
  return NotificationApi.permission
}

/** Request permission when still default; no-op if denied or unsupported. */
export async function prefetchNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  const NotificationApi = getNotificationApi()
  if (!NotificationApi) return 'unsupported'
  if (NotificationApi.permission !== 'default') return NotificationApi.permission
  try {
    return await NotificationApi.requestPermission()
  } catch {
    return NotificationApi.permission
  }
}

export function notifyAnalysisComplete(opts: AnalysisNotificationOptions): void {
  const NotificationApi = getNotificationApi()
  if (!NotificationApi || NotificationApi.permission !== 'granted') return

  const { ticker, jobId, signal, status = 'completed' } = opts
  const isFailed = status === 'failed'
  const title = isFailed ? `${ticker} 分析失败` : `${ticker} 分析完成`
  const body = isFailed
    ? '任务未成功完成，点击查看详情'
    : signal
      ? `信号 ${signal} · 点击查看完整报告`
      : '分析已完成，点击查看报告'

  const target = isFailed ? `/run/${jobId}` : `/report/${jobId}`
  const dedupeKey = `notify-${jobId}-${status}`
  if (sessionStorage.getItem(dedupeKey)) return
  sessionStorage.setItem(dedupeKey, '1')

  try {
    const notification = new NotificationApi(title, {
      body,
      tag: `analysis-${jobId}`,
    })
    notification.onclick = () => {
      window.focus()
      window.location.assign(target)
      notification.close()
    }
  } catch {
    /* ignore — e.g. insecure context */
  }
}
