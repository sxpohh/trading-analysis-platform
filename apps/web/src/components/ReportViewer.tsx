import { useState } from 'react'
import { Link } from 'react-router-dom'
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
import { SafeMarkdown } from './SafeMarkdown'
import { VerdictBar } from './VerdictBar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useIsMobile } from '@/hooks/use-mobile'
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
  { id: 'situation_summary', label: '情境摘要' },
  { id: 'trader_plan', label: '交易方案' },
  { id: 'final_decision', label: '终审' },
  { id: 'debate', label: '辩论' },
  { id: 'full', label: '全文' },
]

const SOURCE_TAB: Record<string, ReportTab> = {
  market: 'market',
  sentiment: 'sentiment',
  news: 'news',
  fundamentals: 'fundamentals',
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
  const [detailMode, setDetailMode] = useState(true)
  const [readingFocus, setReadingFocus] = useState(false)
  const [tab, setTab] = useState<ReportTab>('market')
  const [watchMsg, setWatchMsg] = useState<string | null>(null)
  const [showNewsMd, setShowNewsMd] = useState(false)
  const [showFundMd, setShowFundMd] = useState(false)
  const isMobile = useIsMobile()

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
        <p className="eyebrow">研究报告</p>
        <h1>
          {ticker}
          <span className="report-masthead-meta"> · {analysisDate ?? '—'}</span>
        </h1>
        <p className="deck">
          {insights?.thesis?.trim() ||
            `多智能体协作结论 — ${isLive ? '真实分析模式' : '演示模式'}，请先阅读决策摘要再查看证据。`}
        </p>
        {meta?.data_sources && meta.data_sources.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {meta.data_sources.map((source) => (
              <Badge key={source} variant="outline" className="text-xs">
                数据 {source.replace('akshare:', 'AKShare · ').replace('yfinance', 'Yahoo')}
              </Badge>
            ))}
          </div>
        )}
      </header>

      <div className="report-toolbar">
        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-secondary p-1">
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

        <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-secondary p-1">
          <Button
            variant={readingFocus ? 'pill' : 'ghost'}
            size="sm"
            onClick={() => setReadingFocus((v) => !v)}
            title="切换报告阅读区布局"
          >
            <BookOpen />
            {readingFocus ? '聚焦阅读' : '标准阅读'}
          </Button>
          <Button
            variant={!detailMode ? 'pill' : 'ghost'}
            size="sm"
            onClick={() => setDetailMode(false)}
          >
            <LayoutList />
            摘要
          </Button>
          <Button
            variant={detailMode ? 'pill' : 'ghost'}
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
          {!readOnly && ticker && ticker !== '—' && (
            <Button
              variant="ghost"
              size="sm"
              render={<Link to={`/research/agent?ticker=${encodeURIComponent(ticker)}`} />}
            >
              继续研究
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

        <div className={cn('report-main', readingFocus && 'reading-focus')}>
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
              {isMobile ? (
                <Select value={tab} onValueChange={(v) => setTab(v as ReportTab)}>
                  <SelectTrigger className="w-full">
                    <SelectValue>{TABS.find((t) => t.id === tab)?.label ?? '章节'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {TABS.map((t) => (
                      <SelectItem key={t.id} value={t.id}>
                        {t.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <TabsList className="w-full flex-wrap h-auto">
                  {TABS.map((t) => (
                    <TabsTrigger key={t.id} value={t.id}>
                      {t.label}
                    </TabsTrigger>
                  ))}
                </TabsList>
              )}

              <TabsContent value="market" className="report-content report-prose">
                <SafeMarkdown content={sectionMd('market')} />
              </TabsContent>
              <TabsContent value="sentiment" className="report-content report-prose">
                <SafeMarkdown content={sectionMd('sentiment')} />
              </TabsContent>
              <TabsContent value="news" className="report-content report-prose space-y-4">
                <NewsSummaryCards items={highlights?.news ?? []} />
                {(highlights?.news?.length ?? 0) > 0 ? (
                  <>
                    <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setShowNewsMd((v) => !v)}>
                      {showNewsMd ? '收起原文' : '查看新闻原文'}
                    </Button>
                    {showNewsMd && <SafeMarkdown content={sectionMd('news')} />}
                  </>
                ) : (
                  <SafeMarkdown content={sectionMd('news')} />
                )}
              </TabsContent>
              <TabsContent value="fundamentals" className="report-content report-prose space-y-4">
                <FundamentalsMetricsCard metrics={highlights?.fundamentals ?? []} />
                {(highlights?.fundamentals?.length ?? 0) > 0 ? (
                  <>
                    <Button variant="link" size="sm" className="h-auto p-0" onClick={() => setShowFundMd((v) => !v)}>
                      {showFundMd ? '收起原文' : '查看基本面原文'}
                    </Button>
                    {showFundMd && <SafeMarkdown content={sectionMd('fundamentals')} />}
                  </>
                ) : (
                  <SafeMarkdown content={sectionMd('fundamentals')} />
                )}
              </TabsContent>
              <TabsContent value="situation_summary" className="report-content report-prose">
                <SafeMarkdown content={sectionMd('situation_summary')} />
              </TabsContent>
              <TabsContent value="trader_plan" className="report-content report-prose">
                <SafeMarkdown content={sectionMd('trader_plan')} />
              </TabsContent>
              <TabsContent value="final_decision" className="report-content report-prose">
                <SafeMarkdown content={sectionMd('final_decision')} />
              </TabsContent>
              <TabsContent value="debate">
                <DebateTimeline investment={sections.investment_debate} risk={sections.risk_debate} />
              </TabsContent>
              <TabsContent value="full" className="report-content report-prose">
                <SafeMarkdown content={report} />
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
