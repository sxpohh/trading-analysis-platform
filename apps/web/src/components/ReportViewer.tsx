import { useState } from 'react'
import type { ReportData, ReportMeta, ReportTab, TradeDecision } from '../types/api'

type ReportViewerProps = {
  ticker: string
  report: string
  meta?: ReportMeta | null
  data?: ReportData | null
  onReset: () => void
}

const TABS: { id: ReportTab; label: string }[] = [
  { id: 'summary', label: '摘要' },
  { id: 'market', label: '市场' },
  { id: 'sentiment', label: '情绪' },
  { id: 'news', label: '新闻' },
  { id: 'fundamentals', label: '基本面' },
  { id: 'debate', label: '辩论' },
  { id: 'full', label: '全文' },
]

function formatDuration(seconds: number | null | undefined): string {
  if (seconds == null) return '—'
  const total = Math.round(seconds)
  if (total < 60) return `${total} 秒`
  return `${Math.floor(total / 60)} 分 ${total % 60} 秒`
}

function formatTime(iso: string | undefined): string {
  if (!iso) return '—'
  try {
    return new Date(iso).toLocaleString('zh-CN', { hour12: false })
  } catch {
    return iso
  }
}

function renderMarkdown(md: string): string {
  if (!md) return '<p class="empty">暂无内容</p>'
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

function DecisionCard({ decision }: { decision: TradeDecision }) {
  const signal = decision.signal ?? 'HOLD'
  const signalClass =
    signal === 'BUY' ? 'signal-buy' : signal === 'SELL' ? 'signal-sell' : 'signal-hold'
  const conf =
    decision.confidence != null ? `${Math.round(decision.confidence * 100)}%` : '—'

  return (
    <div className={`decision-card ${signalClass}`}>
      <div className="decision-signal">{signal}</div>
      <div className="decision-grid">
        <div>
          <span className="meta-label">置信度</span>
          <span className="meta-value">{conf}</span>
        </div>
        <div>
          <span className="meta-label">建议仓位</span>
          <span className="meta-value">
            {decision.size_fraction != null
              ? `${Math.round(decision.size_fraction * 100)}%`
              : '—'}
          </span>
        </div>
        <div>
          <span className="meta-label">目标价</span>
          <span className="meta-value">{decision.target_price ?? '—'}</span>
        </div>
        <div>
          <span className="meta-label">止损</span>
          <span className="meta-value">{decision.stop_loss ?? '—'}</span>
        </div>
      </div>
      {decision.rationale && <p className="decision-rationale">{decision.rationale}</p>}
    </div>
  )
}

export function ReportViewer({ ticker, report, meta, data, onReset }: ReportViewerProps) {
  const [tab, setTab] = useState<ReportTab>('summary')
  const isLive = meta?.mode === 'live'
  const sections = data?.sections ?? {}
  const decision = data?.decision

  const sectionMd = (key: string) => sections[key]?.markdown ?? ''

  const debateHtml = () => {
    const invest = sections.investment_debate
    const risk = sections.risk_debate
    const parts: string[] = []
    if (invest?.history) parts.push(`## 多空辩论\n\n${invest.history}`)
    if (risk?.history) parts.push(`## 风控辩论\n\n${risk.history}`)
    return renderMarkdown(parts.join('\n\n'))
  }

  return (
    <section className="panel report-panel">
      <header className="panel-header">
        <div>
          <p className="eyebrow">Analysis Report</p>
          <h2>{ticker} 分析报告</h2>
        </div>
        <button type="button" className="btn-ghost" onClick={onReset}>
          新分析
        </button>
      </header>

      {meta && (
        <div className="report-meta">
          <div className="meta-item">
            <span className="meta-label">耗时</span>
            <span className="meta-value">{formatDuration(meta.duration_sec)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">完成时间</span>
            <span className="meta-value">{formatTime(meta.created_at)}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">模式</span>
            <span className="meta-value">{isLive ? '真实分析' : 'Mock 演示'}</span>
          </div>
          {isLive && (
            <>
              <div className="meta-item">
                <span className="meta-label">LLM</span>
                <span className="meta-value">{meta.provider ?? 'DeepSeek'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">快速模型</span>
                <span className="meta-value">{meta.quick_think_llm ?? '—'}</span>
              </div>
              <div className="meta-item">
                <span className="meta-label">深度模型</span>
                <span className="meta-value">{meta.deep_think_llm ?? '—'}</span>
              </div>
            </>
          )}
        </div>
      )}

      <nav className="report-tabs" aria-label="报告章节">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`report-tab ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <article className="report-content">
        {tab === 'summary' && (
          <>
            {decision && <DecisionCard decision={decision} />}
            {!decision && (
              <p className="empty">暂无结构化决策，请查看全文 Tab。</p>
            )}
          </>
        )}
        {tab === 'market' && (
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('market')) }} />
        )}
        {tab === 'sentiment' && (
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('sentiment')) }} />
        )}
        {tab === 'news' && (
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('news')) }} />
        )}
        {tab === 'fundamentals' && (
          <div dangerouslySetInnerHTML={{ __html: renderMarkdown(sectionMd('fundamentals')) }} />
        )}
        {tab === 'debate' && <div dangerouslySetInnerHTML={{ __html: debateHtml() }} />}
        {tab === 'full' && <div dangerouslySetInnerHTML={{ __html: renderMarkdown(report) }} />}
      </article>

      <footer className="report-disclaimer">
        本报告由 TradingAgents 多智能体引擎生成，仅供学术研究，不构成投资建议。
      </footer>
    </section>
  )
}
