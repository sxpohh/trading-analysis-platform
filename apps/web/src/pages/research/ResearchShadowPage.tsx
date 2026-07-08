import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { BarChart3, ExternalLink, FileUp, Loader2, Play, Upload } from 'lucide-react'
import { registerResearchSession } from '@/api/auth'
import {
  createVibeSession,
  fetchVibeHealth,
  sendVibeMessage,
  shadowReportUrl,
  subscribeVibeEvents,
  uploadVibeFile,
} from '@/api/vibeClient'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { VibeSSEPayload, VibeUploadResult } from '@/types/vibe'
import { humanizeError } from '@/utils/errors'

type WorkflowId = 'train' | 'delta' | 'report'

const WORKFLOWS: {
  id: WorkflowId
  title: string
  description: string
  prompt: (filePath: string) => string
}[] = [
  {
    id: 'train',
    title: '训练影子账户',
    description: '从上传的券商 CSV 提取交易规则，生成影子策略配置。',
    prompt: (filePath) =>
      `从我刚刚上传的交易日志（路径：${filePath}）中训练我的影子账户 —— 展示提取的规则并确认它们符合我的交易习惯。请先加载 shadow-account skill。`,
  },
  {
    id: 'delta',
    title: '盈亏归因对比',
    description: '回测影子策略，分析实际盈亏与影子账户的分歧点。',
    prompt: (filePath) =>
      `基于已上传的交易日志（${filePath}），运行过去 90 天的影子回测，并细化分析我的实际盈亏与影子账户发生分歧的地方（违反规则、过早退出、错过信号）。请先加载 shadow-account skill。`,
  },
  {
    id: 'report',
    title: '生成影子报告',
    description: '输出 8 章节 HTML 报告：净值曲线、夏普比率、归因瀑布图。',
    prompt: (filePath) =>
      `基于交易日志（${filePath}），渲染影子报告并向我提供 URL —— 以你与影子账户的盈亏差距（Delta）为主导。请先加载 shadow-account skill，然后调用 render_shadow_report。`,
  },
]

type LiveLine = { id: string; text: string; tone: 'info' | 'tool' | 'error' }

function formatShadowEvent(eventType: string, data: VibeSSEPayload): string | null {
  if (eventType === 'error' || data.type === 'error') {
    return String(data.message ?? data.content ?? '执行出错')
  }
  if (eventType === 'tool_progress' || data.tool) {
    const tool = String(data.tool ?? data.type ?? 'tool')
    const status = data.status ? ` · ${data.status}` : ''
    const msg = data.message ? `: ${data.message}` : ''
    return `[工具] ${tool}${status}${msg}`
  }
  if (data.content && typeof data.content === 'string') return data.content
  if (data.message && typeof data.message === 'string') return data.message
  return null
}

function extractShadowId(payload: VibeSSEPayload): string | null {
  const text = JSON.stringify(payload)
  const match = text.match(/"shadow_id"\s*:\s*"(shadow_[A-Za-z0-9_]+)"/)
  return match?.[1] ?? null
}

export function ResearchShadowPage() {
  const [vibeOnline, setVibeOnline] = useState<boolean | null>(null)
  const [upload, setUpload] = useState<VibeUploadResult | null>(null)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowId | null>(null)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [liveLines, setLiveLines] = useState<LiveLine[]>([])
  const [shadowId, setShadowId] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const unsubscribeRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    fetchVibeHealth().then(setVibeOnline)
    return () => unsubscribeRef.current?.()
  }, [])

  const handleFile = async (file: File) => {
    setUploading(true)
    setUploadError(null)
    setUpload(null)
    setShadowId(null)
    setLiveLines([])
    try {
      const result = await uploadVibeFile(file)
      setUpload(result)
    } catch (err) {
      setUploadError(humanizeError(err instanceof Error ? err.message : '上传失败'))
    } finally {
      setUploading(false)
    }
  }

  const attachStream = useCallback((sid: string) => {
    unsubscribeRef.current?.()
    setLiveLines([])
    setRunning(true)
    unsubscribeRef.current = subscribeVibeEvents(
      sid,
      (eventType, data) => {
        const line = formatShadowEvent(eventType, data)
        if (line) {
          setLiveLines((prev) => [
            ...prev,
            { id: `${Date.now()}-${prev.length}`, text: line, tone: eventType === 'error' ? 'error' : 'info' },
          ])
        }
        const sidFromPayload = extractShadowId(data)
        if (sidFromPayload) setShadowId(sidFromPayload)
        if (eventType === 'done' || data.type === 'done') {
          setRunning(false)
        }
      },
      (err) => {
        setRunning(false)
        setRunError(humanizeError(err.message))
      },
    )
  }, [])

  const runWorkflow = async (workflowId: WorkflowId) => {
    if (!upload?.file_path) {
      setUploadError('请先上传交易流水 CSV')
      return
    }
    const wf = WORKFLOWS.find((w) => w.id === workflowId)
    if (!wf) return

    setActiveWorkflow(workflowId)
    setRunError(null)
    setShadowId(null)
    setLiveLines([])

    try {
      const session = await createVibeSession(`Shadow · ${wf.title}`)
      await registerResearchSession(session.session_id, session.title)
      setSessionId(session.session_id)
      attachStream(session.session_id)
      await sendVibeMessage(session.session_id, wf.prompt(upload.file_path))
    } catch (err) {
      setRunning(false)
      setRunError(humanizeError(err instanceof Error ? err.message : '启动失败'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-muted-foreground">
          <BarChart3 className="size-3.5" />
          交易复盘
        </div>
        <h2 className="text-lg font-semibold">Shadow Account 影子账户</h2>
        <p className="text-sm text-muted-foreground">
          上传券商导出的交易流水，提取你的交易规则、回测影子策略并生成归因报告。
        </p>
      </div>

      {vibeOnline === false && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
          Vibe 侧车未连接（:8899）。请先启动 <code className="text-xs">vibe-trading serve</code>。
        </div>
      )}

      <section className="space-y-3 rounded-xl border bg-card p-4">
        <h3 className="text-sm font-medium">1. 上传交易流水</h3>
        <p className="text-xs text-muted-foreground">
          支持 CSV / TSV 等常见格式（最大 50MB）。上传后文件将保存在 Vibe 工作区。
        </p>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,.tsv,.txt"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) void handleFile(f)
            e.target.value = ''
          }}
        />
        <div
          className={cn(
            'flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-8 transition',
            uploading ? 'opacity-60' : 'hover:border-primary/50 cursor-pointer',
          )}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
        >
          {uploading ? (
            <Loader2 className="size-8 animate-spin text-muted-foreground" />
          ) : upload ? (
            <FileUp className="size-8 text-primary" />
          ) : (
            <Upload className="size-8 text-muted-foreground" />
          )}
          <div className="text-center">
            {upload ? (
              <>
                <p className="text-sm font-medium">{upload.filename}</p>
                <p className="font-mono text-xs text-muted-foreground">{upload.file_path}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">点击或拖拽上传 CSV 交易流水</p>
            )}
          </div>
          {upload && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation()
                fileInputRef.current?.click()
              }}
            >
              重新上传
            </Button>
          )}
        </div>
        {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-medium">2. 选择工作流</h3>
        <div className="grid gap-3 md:grid-cols-3">
          {WORKFLOWS.map((wf) => (
            <div
              key={wf.id}
              className={cn(
                'space-y-3 rounded-xl border p-4',
                activeWorkflow === wf.id && 'border-primary ring-1 ring-primary/30',
              )}
            >
              <div>
                <h4 className="text-sm font-semibold">{wf.title}</h4>
                <p className="mt-1 text-xs text-muted-foreground">{wf.description}</p>
              </div>
              <Button
                size="sm"
                className="w-full"
                disabled={!upload || running}
                onClick={() => void runWorkflow(wf.id)}
              >
                {running && activeWorkflow === wf.id ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Play className="size-4" />
                )}
                {running && activeWorkflow === wf.id ? '执行中…' : '运行'}
              </Button>
            </div>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">
          也可在{' '}
          <Link to="/research/agent" className="text-primary hover:underline">
            对话
          </Link>{' '}
          中自由描述需求；上传后的文件路径会传给 Agent 工具链。
        </p>
      </section>

      {(running || liveLines.length > 0 || runError) && (
        <section className="space-y-3 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium">执行日志</h3>
            {sessionId && (
              <Link
                to={`/research/agent`}
                className="text-xs text-primary hover:underline"
                onClick={() => {
                  /* session linked in research DB */
                }}
              >
                在对话中查看
              </Link>
            )}
            {running && <Badge variant="secondary">运行中</Badge>}
          </div>
          {runError && <p className="text-sm text-destructive">{runError}</p>}
          <div className="max-h-64 space-y-1 overflow-y-auto rounded-lg border bg-muted/20 p-3 font-mono text-xs">
            {liveLines.length === 0 && running && (
              <p className="text-muted-foreground">等待 Agent 响应…</p>
            )}
            {liveLines.map((line) => (
              <p
                key={line.id}
                className={cn(
                  line.tone === 'error' && 'text-destructive',
                  line.tone === 'tool' && 'text-blue-600 dark:text-blue-400',
                )}
              >
                {line.text}
              </p>
            ))}
          </div>
        </section>
      )}

      {shadowId && (
        <section className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <h3 className="text-sm font-medium">影子报告已生成</h3>
          <p className="mt-1 font-mono text-xs text-muted-foreground">{shadowId}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href={shadowReportUrl(shadowId, 'html')} target="_blank" rel="noreferrer">
              <Button size="sm">
                <ExternalLink className="size-4" />
                查看 HTML 报告
              </Button>
            </a>
            <a href={shadowReportUrl(shadowId, 'pdf')} target="_blank" rel="noreferrer">
              <Button size="sm" variant="outline">
                下载 PDF
              </Button>
            </a>
          </div>
        </section>
      )}
    </div>
  )
}
