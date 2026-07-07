import type { ReportInsights } from '../types/api'

type CompareThesisSectionProps = {
  leftDate: string
  rightDate: string
  left?: ReportInsights | null
  right?: ReportInsights | null
  diff: { thesis: boolean; counterThesis: boolean }
}

function ThesisBlock({
  label,
  text,
  highlight,
}: {
  label: string
  text?: string | null
  highlight: boolean
}) {
  return (
    <div className={`compare-thesis-block${highlight ? ' diff-highlight' : ''}`}>
      <span className="compare-thesis-label">{label}</span>
      <p>{text?.trim() || '暂无'}</p>
    </div>
  )
}

export function CompareThesisSection({
  leftDate,
  rightDate,
  left,
  right,
  diff,
}: CompareThesisSectionProps) {
  const hasContent =
    left?.thesis ||
    left?.counter_thesis ||
    right?.thesis ||
    right?.counter_thesis
  if (!hasContent) return null

  return (
    <section className="compare-thesis-section" aria-label="投资论点对比">
      <h3 className="section-title">论点对比</h3>
      <div className="compare-grid">
        <article className="compare-col">
          <header className="compare-col-header">
            <h4>{leftDate}</h4>
          </header>
          <ThesisBlock label="核心论点" text={left?.thesis} highlight={diff.thesis} />
          <ThesisBlock
            label="主要反方"
            text={left?.counter_thesis}
            highlight={diff.counterThesis}
          />
        </article>
        <article className="compare-col">
          <header className="compare-col-header">
            <h4>{rightDate}</h4>
          </header>
          <ThesisBlock label="核心论点" text={right?.thesis} highlight={diff.thesis} />
          <ThesisBlock
            label="主要反方"
            text={right?.counter_thesis}
            highlight={diff.counterThesis}
          />
        </article>
      </div>
    </section>
  )
}
