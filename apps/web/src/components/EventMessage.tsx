import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import type { AgentEvent } from '@/types/api'
import { Button } from '@/components/ui/button'
import { SafeMarkdown } from '@/components/SafeMarkdown'
import { ToolOutputView } from '@/components/ToolOutputView'
import { parseToolOutput, summarizeAssistantMessage } from '@/lib/tool-output-parser'
import { cn } from '@/lib/utils'

type EventMessageProps = {
  event: AgentEvent
  /** When true, start collapsed and re-collapse if toggled back to idle (job done/failed). */
  collapseWhenIdle?: boolean
}

const ROLE_LABEL: Record<string, string> = {
  tool: '工具',
  assistant: '助手',
  human: '用户',
  ai: '助手',
}

export function eventStableKey(event: AgentEvent, index: number): string {
  return `${event.type}-${event.agent}-${event.phase_id ?? ''}-${index}-${event.message?.slice(0, 32) ?? ''}`
}

function isToolEvent(event: AgentEvent): boolean {
  const role = event.role ?? 'assistant'
  return role === 'tool' || event.agent === 'Tool'
}

function isMarkdownRole(event: AgentEvent): boolean {
  const role = event.role ?? 'assistant'
  return role === 'assistant' || role === 'ai'
}

function resolveBody(event: AgentEvent, showFull: boolean): string {
  if (showFull && event.full_message) return event.full_message
  if (event.truncated && event.full_length && !showFull && !event.full_message) {
    return `${event.message}\n\n…（已截断，共 ${event.full_length} 字符）`
  }
  return event.message
}

export function EventMessage({ event, collapseWhenIdle = false }: EventMessageProps) {
  const [expanded, setExpanded] = useState(false)
  const [showFullOutput, setShowFullOutput] = useState(false)

  useEffect(() => {
    if (collapseWhenIdle) {
      setExpanded(false)
      setShowFullOutput(false)
    }
  }, [collapseWhenIdle])

  const isTool = isToolEvent(event)
  const role = event.role ?? 'assistant'
  const body = resolveBody(event, showFullOutput)
  const parsedTool = useMemo(
    () => (isTool ? parseToolOutput(body) : null),
    [isTool, body],
  )

  const summary = useMemo(() => {
    if (isTool && parsedTool) return parsedTool.summary
    if (isMarkdownRole(event)) return summarizeAssistantMessage(body)
    return summarizeAssistantMessage(body)
  }, [isTool, parsedTool, event, body])

  const roleLabel = ROLE_LABEL[role] ?? event.agent

  return (
    <article
      className={cn(
        'min-w-0 max-w-full overflow-hidden rounded-lg border border-border/50 bg-card shadow-sm',
        isTool && 'bg-secondary/30',
        event.type === 'error' && 'border-destructive/30 bg-destructive/5',
      )}
    >
      <button
        type="button"
        className="flex w-full min-w-0 items-start gap-2 px-3 py-2.5 text-left transition-colors hover:bg-muted/30"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        {expanded ? (
          <ChevronDown className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronRight className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        )}
        <span className="min-w-0 flex-1">
          <span className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            {roleLabel}
          </span>
          <span className="mt-0.5 block text-sm leading-snug text-foreground [overflow-wrap:anywhere]">
            {summary}
          </span>
          {!expanded && (
            <span className="mt-0.5 block text-xs text-muted-foreground">点击展开详情</span>
          )}
        </span>
      </button>

      {expanded && (
        <div className="border-t border-border/40 px-3 pb-3 pt-2">
          {isTool && parsedTool ? (
            <ToolOutputView parsed={parsedTool} />
          ) : isMarkdownRole(event) ? (
            <div className="report-prose min-w-0 max-w-full text-sm break-words [overflow-wrap:anywhere]">
              <SafeMarkdown content={body} />
            </div>
          ) : (
            <p className="text-sm leading-relaxed break-words text-foreground [overflow-wrap:anywhere]">
              {body}
            </p>
          )}

          {event.tool_calls && event.tool_calls.length > 0 && (
            <details className="mt-2 text-xs text-muted-foreground">
              <summary className="cursor-pointer">工具参数</summary>
              <pre className="mt-1 max-w-full overflow-x-auto whitespace-pre-wrap break-all font-mono">
                {JSON.stringify(event.tool_calls, null, 2)}
              </pre>
            </details>
          )}

          {event.truncated && (event.full_message || event.full_length) && (
            <Button
              variant="link"
              size="sm"
              className="mt-1 h-auto p-0"
              onClick={() => setShowFullOutput((v) => !v)}
            >
              {showFullOutput ? '收起完整输出' : '展开完整输出'}
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
