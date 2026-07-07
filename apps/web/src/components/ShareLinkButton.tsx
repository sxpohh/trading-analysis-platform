import { useState } from 'react'
import { createBacktestShare, createReportShare } from '../api/client'

type ShareLinkButtonProps = {
  resourceType: 'report' | 'backtest'
  resourceId: string
  disabled?: boolean
}

export function ShareLinkButton({ resourceType, resourceId, disabled }: ShareLinkButtonProps) {
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const handleShare = async () => {
    setBusy(true)
    setMessage(null)
    try {
      const res =
        resourceType === 'report'
          ? await createReportShare(resourceId)
          : await createBacktestShare(resourceId)
      const url = `${window.location.origin}/s/${res.token}`
      await navigator.clipboard.writeText(url)
      setMessage('只读链接已复制')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '生成分享链接失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="share-link-wrap">
      <button type="button" className="btn-ghost" onClick={handleShare} disabled={disabled || busy}>
        分享
      </button>
      {message && <span className="share-link-msg">{message}</span>}
    </span>
  )
}
