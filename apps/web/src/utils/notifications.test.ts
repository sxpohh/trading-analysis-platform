import { afterEach, describe, expect, it, vi } from 'vitest'
import { notifyAnalysisComplete, prefetchNotificationPermission } from './notifications'

function stubNotification(permission: NotificationPermission, requestPermission?: () => Promise<NotificationPermission>) {
  const NotificationMock = vi.fn().mockImplementation(() => ({
    onclick: null as (() => void) | null,
    close: vi.fn(),
  })) as unknown as typeof Notification
  Object.defineProperty(NotificationMock, 'permission', { value: permission })
  if (requestPermission) {
    NotificationMock.requestPermission = requestPermission
  }
  vi.stubGlobal('window', {
    Notification: NotificationMock,
    focus: vi.fn(),
    location: { assign: vi.fn() },
  })
  return NotificationMock
}

describe('notifications', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('prefetchNotificationPermission requests when default', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted')
    stubNotification('default', requestPermission)

    const result = await prefetchNotificationPermission()
    expect(requestPermission).toHaveBeenCalled()
    expect(result).toBe('granted')
  })

  it('notifyAnalysisComplete creates notification when granted', () => {
    const NotificationMock = stubNotification('granted')

    notifyAnalysisComplete({ ticker: 'AAPL', jobId: 'job-1', signal: 'BUY' })

    expect(NotificationMock).toHaveBeenCalledWith(
      'AAPL 分析完成',
      expect.objectContaining({
        body: '信号 BUY · 点击查看完整报告',
        tag: 'analysis-job-1',
      }),
    )
  })

  it('notifyAnalysisComplete is no-op when permission denied', () => {
    const NotificationMock = stubNotification('denied')

    notifyAnalysisComplete({ ticker: 'AAPL', jobId: 'job-1' })
    expect(NotificationMock).not.toHaveBeenCalled()
  })
})
