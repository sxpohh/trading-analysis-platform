import { useState } from 'react'
import { BookOpen, LayoutList } from 'lucide-react'
import { CostPanel } from './CostPanel'
import { DebateTimeline } from './DebateTimeline'
import { DecisionTrajectory } from './DecisionTrajectory'
import { EvidenceCards } from './EvidenceCards'
import { FundamentalsMetricsCard } from './FundamentalsMetricsCard'
import { HeroDecision } from './HeroDecision'
import { MarketChartPanel } from './MarketChartPanel'
import { MemoryReflectionPanel } from './MemoryReflectionPanel'
import { NewsSummaryCards } from './NewsSummaryCards'
import { PriceContext } from './PriceContext'
import { ReportExportMenu } from './ReportExportMenu'
import { ShareLinkButton } from './ShareLinkButton'
import { VerdictBar } from './VerdictBar'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'
import type { ReportData, ReportMeta, ReportTab, UserVerdict } from '@/types/api'

type ReportViewerProps = {
  jobId: string
  ticker: string
  report: string
  meta?: ReportMeta | null
  data?: ReportData | null
  tradeDate?: string | null
  verdict?: UserVerdict | null
  readOnly?: boolean
  onReset: () => void
  onAddWatchlist?: () => Promise<void>
  onSaveVerdict?: (verdict: string, note: string) => Promise<void>
}

const TABS: { id: ReportTab; label: string }[] = [
  { id: 'market', label: '市场' },
  { id: 'sentiment', label: '情绪' },
  { id: 'news', label: '新闻' },
  { id: 'fundamentals', label: '基本面' },
  { id: 'debate', label: '辩论' },
  { id: 'full', label: '全文' },
]

const SOURCE_TAB: Record<string, ReportTab> = {
  market: 'market',
  sentiment: 'sentiment',
  news: 'news',
  fundamentals: 'fundamentals',
}

function renderMarkdown(md: string): string {
  if (!md) return '<p class="report-empty">暂无内容</p>'
  return md
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>')
    .replace(/^---$/gim, '<hr />')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/(<li>.*<\/li>\n?)+/g, (m) => `<ul>${m}</ul>`)
    .replace(/\n\n/g, '</p><p>')
    .replace(/^(?!<[hubl])/gm, (line) => (line.trim() ? `<p>${line}</p>` : ''))
}

export function ReportViewer({
  jobId,
  ticker,
  report,
  meta,
  data,
  tradeDate,
  verdict,
  readOnly = false,
  onReset,
  onAddWatchlist,
  onSaveVerdict,
}: ReportViewerProps) {
  const [detailMode, setDetailMode] = useState(false)
  const [readingLight, setReadingLight] = useState(true)
  const [tab, setTab] = useState<ReportTab>('market')
  const [watchMsg, setWatchMsg] = useState<string | null>(null)

  const sections = data?.sections ?? {}
  const decision = data?.decision
  const insights = data?.insights
  const highlights = data?.highlights
  const memoryContext = data?.memory_context
  const analysisDate = tradeDate ?? meta?.date ?? null
  const isLive = meta?.mode === 'live'

  const sectionMd = (key: string) => sections[key]?.markdown ?? ''

  const handleWatchlist = async () => {
    if (!onAddWatchlist) return
    try {
      await onAddWatchlist()
      setWatchMsg('已加入自选股')
    } catch (err) {
      setWatchMsg(err instanceof Error ? err.message : '添加失败')
    }
  }

  const jumpToSource = (source: string) => {
    const t = SOURCE_TAB[source]
    if (t) {
      setDetailMode(true)
      setTab(t)
    }
  }

  return (
    <article className="report-page report-panel-v2 w-full">
      <header className="report-masthead">
        <p className="eyebrow">Research Report</p>
        <h1>
          {ticker}
          <span className="report-masthead-meta"> · {analysisDate ?? '—'}</span>
        </h1>
        <p className="deck">
          {insights?.thesis?.trim() ||
            `多智能体协作结论 — ${isLive ? '真实分析模式' : '演示模式'}，请先阅读决策摘要再查看证据。`}
        </p>
      </header>

      <div className="report-toolbar">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border/60 bg-muted/30 p-1">
          <ReportExportMenu
            jobId={jobId}
            ticker={ticker}
            tradeDate={analysisDate}
            markdown={report}
            data={data}
            verdict={verdict}
            investmentDebate={sections.investment_debate}
            riskDebate={sections.risk_debate}
          />
          {!readOnly && <ShareLinkButton resourceType="report" resourceId={jobId} />}
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-border/60 bg-muted/30 p-1">
          <Button
            variant={readingLight ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setReadingLight((v) => !v)}
            title="切换报告阅读区配色"
          >
            <BookOpen />
            {readingLight ? '纸感阅读' : '深色阅读'}
          </Button>
          <Button
            variant={!detailMode ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setDetailMode(false)}
          >
            <LayoutList />
            摘要
          </Button>
          <Button
            variant={detailMode ? 'secondary' : 'ghost'}
            size="sm"
            onClick={() => setDetailMode(true)}
          >
            章节
          </Button>
          {onAddWatchlist && !readOnly && (
            <Button variant="ghost" size="sm" onClick={handleWatchlist}>
              加入自选
            </Button>
          )}
          {!readOnly && (
            <Button variant="ghost" size="sm" onClick={onReset}>
              新分析
            </Button>
          )}
        </div>
      </div>

      {watchMsg && <p className="text-sm text-muted-foreground">{watchMsg}</p>}

      <div className="report-layout">
        <aside className="report-sidebar">
          {decision ? (
            <HeroDecision
              decision={decision}
              thesis={insights?.thesis}
              counterThesis={insights?.counter_thesis}
              confidenceExplanation={insights?.confidence_explanation}
            />
          ) : (
            <p className="text-sm text-muted-foreground">暂无结构化决策</p>
          )}

          <PriceContext ticker={ticker} decision={decision} />
          <CostPanel meta={meta} />

          {onSaveVerdict && !readOnly && (
            <VerdictBar initial={verdict} onSave={(v, n) => onSaveVerdict(v, n)} />
          )}

          {!readOnly && <DecisionTrajectory ticker={ticker} currentJobId={jobId} />}
          <MemoryReflectionPanel context={memoryContext} />
        </aside>

        <div className={cn('report-main', readingLight && 'reading-light')}>
          <MarketChartPanel
            ticker={ticker}
            tradeDate={analysisDate}
            targetPrice={decision?.target_price}
            stopLoss={decision?.stop_loss}
          />

          {!detailMode && (
            <>
              <EvidenceCards items={insights?.evidence ?? []} onJump={jumpToSource} />
              <DebateTimeline investment={sections.investment_debate} risk={sections.risk_debate} />
            </>
          )}

          {detailMode && (
            <Tabs value={tab} onValueChange={(v) => setTab(v as ReportTab)} className="gap-4">
              <TabsList className="w-full flex-wrap h-auto">
                {TABS.map((t) => (
                  <TabsTrigger key={t.id} value={t.id}>
                    {t.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              <TabsContent value="market" className="report-content report-prose">
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('market')) }} />
              </TabsContent>
              <TabsContent value="sentiment" className="report-content report-prose">
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('sentiment')) }} />
              </TabsContent>
              <TabsContent value="news" className="report-content report-prose space-y-4">
                <NewsSummaryCards items={highlights?.news ?? []} />
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('news')) }} />
              </TabsContent>
              <TabsContent value="fundamentals" className="report-content report-prose space-y-4">
                <FundamentalsMetricsCard metrics={highlights?.fundamentals ?? []} />
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('fundamentals')) }} />
              </TabsContent>
              <TabsContent value="debate">
                <DebateTimeline investment={sections.investment_debate} risk={sections.risk_debate} />
              </TabsContent>
              <TabsContent value="full" className="report-content report-prose">
                <div dangerouslySetInnerHTML={{ __html: renderMarkdown(report) }} />
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>

      <footer className="report-disclaimer">
        本报告由 TradingAgents 多智能体引擎生成，仅供学术研究，不构成投资建议。Job{' '}
        {jobId.slice(0, 8)}
      </footer>
    </article>
  )
}
