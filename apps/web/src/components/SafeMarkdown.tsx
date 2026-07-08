import type { Components } from 'react-markdown'

import ReactMarkdown from 'react-markdown'

import remarkBreaks from 'remark-breaks'

import remarkGfm from 'remark-gfm'

import rehypeSanitize from 'rehype-sanitize'

import { formatMarkdownNumbers } from '@/lib/format-markdown'

import { cn } from '@/lib/utils'



type SafeMarkdownProps = {

  content: string

  className?: string

  emptyMessage?: string

}



const markdownComponents: Components = {

  table: ({ children }) => (
    <div className="my-3 max-w-full overflow-hidden">
      <table className="w-full table-fixed border-collapse text-sm">{children}</table>
    </div>
  ),

  thead: ({ children }) => <thead className="bg-secondary/50">{children}</thead>,

  th: ({ children }) => (

    <th className="border border-border px-3 py-2 text-left font-semibold">{children}</th>

  ),

  td: ({ children }) => (
    <td className="border border-border px-3 py-2 align-top break-words [overflow-wrap:anywhere]">
      {children}
    </td>
  ),

  pre: ({ children }) => (

    <pre className="my-3 overflow-x-auto rounded-md bg-secondary p-3 font-mono text-xs leading-relaxed">

      {children}

    </pre>

  ),

  code: ({ className, children }) => {

    const isBlock = className?.includes('language-')

    if (isBlock) {

      return <code className={cn('font-mono text-xs', className)}>{children}</code>

    }

    return (

      <code className="rounded bg-secondary px-1 py-0.5 font-mono text-xs">{children}</code>

    )

  },

}



export function SafeMarkdown({

  content,

  className,

  emptyMessage = '暂无内容',

}: SafeMarkdownProps) {

  if (!content?.trim()) {

    return <p className="report-empty">{emptyMessage}</p>

  }



  const normalized = formatMarkdownNumbers(content)



  return (

    <div className={cn('report-prose', className)}>

      <ReactMarkdown

        remarkPlugins={[remarkGfm, remarkBreaks]}

        rehypePlugins={[rehypeSanitize]}

        components={markdownComponents}

      >

        {normalized}

      </ReactMarkdown>

    </div>

  )

}

