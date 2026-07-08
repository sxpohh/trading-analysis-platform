import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { registerResearchSession, fetchResearchSessions } from '@/api/auth'
import {
  cancelVibeSession,
  createVibeSession,
  fetchVibeHealth,
  fetchVibeMessages,
  sendVibeMessage,
  subscribeVibeEvents,
} from '@/api/vibeClient'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { SafeMarkdown } from '@/components/SafeMarkdown'
import type { ResearchSessionRecord, VibeMessage, VibeSSEPayload } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

type LiveLine = {
  id: string
  text: string
  tone: 'info' | 'tool' | 'error'
}

function formatEventLine(eventType: string, data: VibeSSEPayload): string | null {
  if (eventType === 'error' || data.type === 'error') {
    return String(data.message ?? data.content ?? '执行出错')
  }
  if (eventType === 'tool_progress' || data.tool) {
    const tool = String(data.tool ?? data.type ?? 'tool')
    const status = data.status ? ` · ${data.status}` : ''
    const msg = data.message ? `: ${data.message}` : ''
    return `[工具] ${tool}${status}${msg}`
  }
  if (data.content && typeof data.content === 'string') {
    return data.content
  }
  if (data.message && typeof data.message === 'string') {
    return data.message
  }
  return null
}

export function ResearchAgentPage() {
  const [searchParams] = useSearchParams()
  const ticker = searchParams.get('ticker')?.trim() ?? ''

  const [vibeOnline, setVibeOnline] = useState<boolean | null>(null)
  const [sessions, setSessions] = useState<ResearchSessionRecord[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  const [messages, setMessages] = useState<VibeMessage[]>([])
  const [liveLines, setLiveLines] = useState<LiveLine[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [streaming, setStreaming] = useState(false)
  const unsubscribeRef = useRef<(() => void) | null>(null)
  const tickerBootstrapped = useRef(false)

  const loadSessions = useCallback(async () => {
    const rows = await fetchResearchSessions()
    setSessions(rows)
    return rows
  }, [])

  const loadMessages = useCallback(async (sessionId: string) => {
    const msgs = await fetchVibeMessages(sessionId)
    setMessages(msgs)
  }, [])

  const attachStream = useCallback((sessionId: string) => {
    unsubscribeRef.current?.()
    setLiveLines([])
    setStreaming(true)
    unsubscribeRef.current = subscribeVibeEvents(
      sessionId,
      (eventType, data) => {
        const line = formatEventLine(eventType, data)
        if (!line) return
        setLiveLines((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${prev.length}`,
            text: line,
            tone: eventType === 'error' ? 'error' : data.tool ? 'tool' : 'info',
          },
        ])
        if (eventType === 'attempt_complete' || eventType === 'session_idle') {
          const failed =
            eventType === 'error' ||
            data.type === 'error' ||
            data.status === 'failed' ||
            data.status === 'error'
          if (failed) {
            const msg = String(
              data.message ?? data.content ?? '研究任务未完成，请修改问题后重试',
            )
            setError(humanizeError(msg))
            toast.error('研究未完成', { description: humanizeError(msg) })
          }
          setStreaming(false)
          void loadMessages(sessionId)
        }
      },
      (err) => {
        setStreaming(false)
        setError(humanizeError(err.message))
      },
    )
  }, [loadMessages])

  const selectSession = useCallback(
    async (sessionId: string) => {
      setError(null)
      setActiveSessionId(sessionId)
      await loadMessages(sessionId)
      attachStream(sessionId)
    },
    [attachStream, loadMessages],
  )

  const createSession = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      const title = ticker ? `研究 ${ticker}` : `研究 ${new Date().toLocaleString('zh-CN')}`
      const session = await createVibeSession(title)
      await registerResearchSession(session.session_id, title)
      await loadSessions()
      await selectSession(session.session_id)
      return session.session_id
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '创建会话失败'))
      return null
    } finally {
      setBusy(false)
    }
  }, [loadSessions, selectSession, ticker])

  useEffect(() => {
    fetchVibeHealth().then(setVibeOnline)
    loadSessions().catch(() => setSessions([]))
    return () => unsubscribeRef.current?.()
  }, [loadSessions])

  useEffect(() => {
    if (!ticker || tickerBootstrapped.current) return
    tickerBootstrapped.current = true
    const prompt = `请对 ${ticker} 做简要市场研究：近期走势、关键催化、主要风险。`
    void (async () => {
      setBusy(true)
      setError(null)
      try {
        let sessionId = activeSessionId
        if (!sessionId) {
          const title = `研究 ${ticker}`
          const session = await createVibeSession(title)
          await registerResearchSession(session.session_id, title)
          await loadSessions()
          sessionId = session.session_id
          setActiveSessionId(sessionId)
          await loadMessages(sessionId)
        }
        await sendVibeMessage(sessionId, prompt)
        setMessages((prev) => [
          ...prev,
          {
            message_id: `local-ticker-${Date.now()}`,
            session_id: sessionId!,
            role: 'user',
            content: prompt,
            created_at: new Date().toISOString(),
          },
        ])
        attachStream(sessionId)
      } catch (err) {
        const msg = humanizeError(err instanceof Error ? err.message : '自动发起研究失败')
        setError(msg)
        setInput(prompt)
        toast.error('无法自动发起研究', { description: msg })
      } finally {
        setBusy(false)
      }
    })()
  }, [ticker, activeSessionId, attachStream, loadMessages, loadSessions])

  const handleSend = async () => {
    const content = input.trim()
    if (!content || !activeSessionId) return
    setBusy(true)
    setError(null)
    try {
      await sendVibeMessage(activeSessionId, content)
      setInput('')
      setMessages((prev) => [
        ...prev,
        {
          message_id: `local-${Date.now()}`,
          session_id: activeSessionId,
          role: 'user',
          content,
          created_at: new Date().toISOString(),
        },
      ])
      attachStream(activeSessionId)
    } catch (err) {
      setError(humanizeError(err instanceof Error ? err.message : '发送失败'))
    } finally {
      setBusy(false)
    }
  }

  const handleCancel = async () => {
    if (!activeSessionId) return
    await cancelVibeSession(activeSessionId)
    setStreaming(false)
  }

  return (
    <div className="flex min-h-[70vh] flex-col gap-4 lg:flex-row">
      <aside className="w-full shrink-0 space-y-3 lg:w-56">
        <Button className="w-full" onClick={() => void createSession()} disabled={busy || vibeOnline === false}>
          新建会话
        </Button>
        {vibeOnline === false && (
          <p className="text-xs text-destructive">Vibe 侧车未启动（:8899）</p>
        )}
        <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border/60 p-2 text-sm lg:max-h-[70vh]">
          {sessions.length === 0 && (
            <li className="px-2 py-3 text-muted-foreground">暂无会话</li>
          )}
          {sessions.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => void selectSession(s.vibe_session_id)}
                className={`w-full rounded-md px-2 py-2 text-left hover:bg-secondary/60 ${
                  activeSessionId === s.vibe_session_id ? 'bg-secondary font-medium' : ''
                }`}
              >
                <div className="truncate">{s.title || s.vibe_session_id.slice(0, 8)}</div>
                <div className="truncate text-xs text-muted-foreground">{s.created_at}</div>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="flex min-h-[60vh] min-w-0 flex-1 flex-col rounded-xl border border-border/60 bg-card/30">
        {error && (
          <div className="border-b border-destructive/30 bg-destructive/10 px-4 py-2 text-sm text-destructive">
            {error}
          </div>
        )}

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {!activeSessionId && (
            <p className="text-sm text-muted-foreground">选择或新建会话开始研究</p>
          )}
          {messages.map((m) => (
            <div
              key={m.message_id}
              className={`rounded-lg px-3 py-2 text-sm ${
                m.role === 'user' ? 'ml-8 bg-primary/15' : 'mr-8 bg-secondary/40'
              }`}
            >
              <div className="mb-1 text-xs font-medium text-muted-foreground">
                {m.role === 'user' ? '你' : 'Agent'}
              </div>
              {m.role === 'assistant' ? (
                <SafeMarkdown content={m.content} />
              ) : (
                <p className="whitespace-pre-wrap break-words">{m.content}</p>
              )}
            </div>
          ))}
          {liveLines.map((line) => (
            <div
              key={line.id}
              className={`mr-8 rounded-md border px-3 py-2 text-xs ${
                line.tone === 'error'
                  ? 'border-destructive/40 text-destructive'
                  : line.tone === 'tool'
                    ? 'border-border/60 text-muted-foreground'
                    : 'border-border/40 text-foreground'
              }`}
            >
              {line.text}
            </div>
          ))}
          {streaming && (
            <p className="text-xs text-muted-foreground animate-pulse">Agent 正在运行…</p>
          )}
        </div>

        <div className="flex gap-2 border-t border-border/60 p-3">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              ticker
                ? `围绕 ${ticker} 提问，例如回测、新闻、因子…`
                : '输入研究问题，支持自然语言策略描述'
            }
            disabled={!activeSessionId || busy}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                void handleSend()
              }
            }}
          />
          <Button onClick={() => void handleSend()} disabled={!activeSessionId || busy || !input.trim()}>
            发送
          </Button>
          {streaming && (
            <Button variant="outline" onClick={() => void handleCancel()}>
              停止
            </Button>
          )}
        </div>
      </section>
    </div>
  )
}
