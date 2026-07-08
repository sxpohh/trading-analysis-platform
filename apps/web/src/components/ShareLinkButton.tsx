import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { createBacktestShare, createReportShare } from '@/api/client'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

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
      toast.success('分享链接已复制到剪贴板')
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '生成分享链接失败')
    } finally {
      setBusy(false)
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={handleShare} disabled={disabled || busy}>
        <Share2 />
        分享
      </Button>
      <span
        role="status"
        aria-live="polite"
        className={cn(
          'text-xs',
          message
            ? message.includes('失败')
              ? 'text-destructive'
              : 'text-muted-foreground'
            : 'sr-only',
        )}
      >
        {message ?? ' '}
      </span>
    </span>
  )
}
