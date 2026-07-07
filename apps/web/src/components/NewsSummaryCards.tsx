import type { NewsHighlight } from '../types/api'

type NewsSummaryCardsProps = {
  items: NewsHighlight[]
}

export function NewsSummaryCards({ items }: NewsSummaryCardsProps) {
  if (items.length === 0) return null

  return (
    <section className="news-summary-cards" aria-label="新闻摘要">
      <h3 className="section-title">要闻速览</h3>
      <ul>
        {items.map((item, i) => (
          <li key={`${item.date ?? 'na'}-${i}`} className="news-summary-card">
            {item.date && <time className="news-summary-date">{item.date}</time>}
            <p className="news-summary-title">{item.title}</p>
            {item.summary && <p className="news-summary-body">{item.summary}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
