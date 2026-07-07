import type { NewsHighlight } from '@/types/api'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

type NewsSummaryCardsProps = {
  items: NewsHighlight[]
}

export function NewsSummaryCards({ items }: NewsSummaryCardsProps) {
  if (items.length === 0) return null

  return (
    <section className="space-y-3" aria-label="新闻摘要">
      <h3 className="text-sm font-medium">要闻速览</h3>
      <ul className="grid gap-3">
        {items.map((item, i) => (
          <li key={`${item.date ?? 'na'}-${i}`}>
            <Card size="sm">
              <CardHeader className="pb-1">
                {item.date && (
                  <time className="text-xs text-muted-foreground">{item.date}</time>
                )}
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-sm font-medium leading-snug">{item.title}</p>
                {item.summary && (
                  <p className="text-sm leading-relaxed text-muted-foreground">{item.summary}</p>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
