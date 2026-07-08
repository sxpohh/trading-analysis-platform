import type { EvidenceItem } from '@/types/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { cn } from '@/lib/utils'

type EvidenceCardsProps = {
  items: EvidenceItem[]
  onJump?: (source: string) => void
}

const POLARITY_SURFACE: Record<string, string> = {
  positive: 'bg-card shadow-[inset_4px_0_0_0_#ffffff]',
  negative: 'bg-destructive/5 shadow-[inset_4px_0_0_0_#f3727f]',
  neutral: 'bg-secondary shadow-[inset_4px_0_0_0_#4d4d4d]',
  support: 'bg-card shadow-[inset_4px_0_0_0_#ffffff]',
  risk: 'bg-destructive/5 shadow-[inset_4px_0_0_0_#f3727f]',
}

export function EvidenceCards({ items, onJump }: EvidenceCardsProps) {
  if (items.length === 0) return null

  return (
    <section aria-label="关键证据" className="space-y-3">
      <h3 className="text-sm font-bold">关键证据</h3>
      <ul className="grid gap-3 sm:grid-cols-2">
        {items.map((item, i) => (
          <li key={`${item.source}-${i}`}>
            <Card
              size="sm"
              className={cn(POLARITY_SURFACE[item.polarity] ?? POLARITY_SURFACE.neutral)}
            >
              <CardHeader className="pb-1">
                <CardTitle className="text-xs font-bold text-muted-foreground">
                  {item.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="text-sm leading-snug">{item.claim}</p>
                {onJump && (
                  <Button variant="link" size="sm" className="h-auto p-0" onClick={() => onJump(item.source)}>
                    查看章节
                  </Button>
                )}
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  )
}
