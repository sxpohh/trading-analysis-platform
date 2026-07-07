import type { EvidenceItem } from '../types/api'

type EvidenceCardsProps = {
  items: EvidenceItem[]
  onJump?: (source: string) => void
}

export function EvidenceCards({ items, onJump }: EvidenceCardsProps) {
  if (items.length === 0) return null

  return (
    <section className="evidence-cards" aria-label="关键证据">
      <h3 className="section-title">关键证据</h3>
      <ul>
        {items.map((item, i) => (
          <li key={`${item.source}-${i}`} className={`evidence-card polarity-${item.polarity}`}>
            <span className="evidence-label">{item.label}</span>
            <p>{item.claim}</p>
            {onJump && (
              <button type="button" className="table-link" onClick={() => onJump(item.source)}>
                查看章节
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
