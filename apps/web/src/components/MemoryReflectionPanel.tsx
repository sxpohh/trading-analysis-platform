import type { MemoryContext } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

type MemoryReflectionPanelProps = {
  context?: MemoryContext | null
}

export function MemoryReflectionPanel({ context }: MemoryReflectionPanelProps) {
  if (!context) return null

  const slots = (context.slots ?? []).filter((s) => s.matches.length > 0 || s.stored_count > 0)
  const lessons = context.reflection?.recent_lessons ?? []
  if (slots.length === 0 && lessons.length === 0 && !context.query_preview) return null

  return (
    <Card size="sm" aria-label="记忆与反思">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">记忆与反思</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {context.query_preview && (
          <div className="rounded-lg bg-secondary px-3 py-2 text-sm shadow-[0_8px_8px_rgba(0,0,0,0.3)]">
            <p className="text-xs font-bold text-muted-foreground">检索情境</p>
            <p className="mt-1 leading-snug">{context.query_preview}</p>
          </div>
        )}

        {slots.map((slot) => (
          <div key={slot.key} className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold">{slot.label}</span>
              <Badge variant="outline" className="font-normal">
                库内 {slot.stored_count} 条
              </Badge>
            </div>
            {slot.matches.length === 0 ? (
              <p className="text-xs text-muted-foreground">本次未命中相似历史情境</p>
            ) : (
              <ul className="space-y-2">
                {slot.matches.map((match, i) => (
                  <li key={`${slot.key}-${i}`} className="spotify-list-item text-sm">
                    <Badge variant="secondary" className="mb-1 font-normal">
                      相似度 {Math.round(match.similarity * 100)}%
                    </Badge>
                    <p className="leading-snug">{match.situation}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{match.lesson}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}

        {context.reflection?.note && (
          <p className="text-xs text-muted-foreground">{context.reflection.note}</p>
        )}

        {lessons.length > 0 && (
          <>
            <Separator />
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-muted-foreground">近期反思教训</h4>
              <ul className="space-y-2">
                {lessons.map((lesson, i) => (
                  <li key={`${lesson.component}-${i}`} className="spotify-list-item text-sm">
                    <div className="mb-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                      <span>{lesson.label}</span>
                      {lesson.trade_date && <span>{lesson.trade_date}</span>}
                      {lesson.signal && <Badge variant="outline">{lesson.signal}</Badge>}
                      {lesson.realised_return != null && (
                        <span>{(lesson.realised_return * 100).toFixed(1)}%</span>
                      )}
                    </div>
                    <p className="leading-snug">{lesson.lesson}</p>
                  </li>
                ))}
              </ul>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
