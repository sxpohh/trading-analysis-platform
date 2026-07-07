import ReactMarkdown from 'react-markdown'
import rehypeSanitize from 'rehype-sanitize'
import { cn } from '@/lib/utils'

type SafeMarkdownProps = {
  content: string
  className?: string
  emptyMessage?: string
}

export function SafeMarkdown({
  content,
  className,
  emptyMessage = '暂无内容',
}: SafeMarkdownProps) {
  if (!content?.trim()) {
    return <p className="report-empty">{emptyMessage}</p>
  }

  return (
    <div className={cn(className)}>
      <ReactMarkdown rehypePlugins={[rehypeSanitize]}>{content}</ReactMarkdown>
    </div>
  )
}
