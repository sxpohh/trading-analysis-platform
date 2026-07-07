export type AnalysisNotificationOptions = {
  ticker: string
  jobId: string
  signal?: string | null
}

function getNotificationApi(): typeof Notification | undefined {
  if (typeof window === 'undefined' || !('Notification' in window)) return undefined
  return window.Notification
}

export function isNotificationSupported(): boolean {
  return getNotificationApi() != null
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

  const { ticker, jobId, signal } = opts
  const body = signal
    ? `信号 ${signal} · 点击查看完整报告`
    : '分析已完成，点击查看报告'

  try {
    const notification = new NotificationApi(`${ticker} 分析完成`, {
      body,
      tag: `analysis-${jobId}`,
    })
    notification.onclick = () => {
      window.focus()
      window.location.assign(`/report/${jobId}`)
      notification.close()
    }
  } catch {
    /* ignore — e.g. insecure context */
  }
}
