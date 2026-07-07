import type { MemoryContext } from '../types/api'

type MemoryReflectionPanelProps = {
  context?: MemoryContext | null
}

export function MemoryReflectionPanel({ context }: MemoryReflectionPanelProps) {
  if (!context) return null

  const slots = (context.slots ?? []).filter((s) => s.matches.length > 0 || s.stored_count > 0)
  const lessons = context.reflection?.recent_lessons ?? []
  if (slots.length === 0 && lessons.length === 0 && !context.query_preview) return null

  return (
    <section className="memory-panel" aria-label="记忆与反思">
      <h3 className="section-title">记忆与反思</h3>
      {context.query_preview && (
        <p className="memory-query">
          <span className="memory-query-label">检索情境</span>
          {context.query_preview}
        </p>
      )}

      {slots.map((slot) => (
        <div key={slot.key} className="memory-slot">
          <div className="memory-slot-header">
            <span className="memory-slot-label">{slot.label}</span>
            <span className="memory-slot-count">库内 {slot.stored_count} 条</span>
          </div>
          {slot.matches.length === 0 ? (
            <p className="memory-empty">本次未命中相似历史情境</p>
          ) : (
            <ul className="memory-match-list">
              {slot.matches.map((match, i) => (
                <li key={`${slot.key}-${i}`} className="memory-match">
                  <span className="memory-similarity">
                    相似度 {Math.round(match.similarity * 100)}%
                  </span>
                  <p className="memory-situation">{match.situation}</p>
                  <p className="memory-lesson">{match.lesson}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}

      {context.reflection?.note && (
        <p className="memory-reflection-note">{context.reflection.note}</p>
      )}

      {lessons.length > 0 && (
        <div className="memory-lessons">
          <h4 className="memory-lessons-title">近期反思教训</h4>
          <ul>
            {lessons.map((lesson, i) => (
              <li key={`${lesson.component}-${i}`} className="memory-lesson-row">
                <div className="memory-lesson-meta">
                  <span>{lesson.label}</span>
                  {lesson.trade_date && <span>{lesson.trade_date}</span>}
                  {lesson.signal && <span>{lesson.signal}</span>}
                  {lesson.realised_return != null && (
                    <span>{(lesson.realised_return * 100).toFixed(1)}%</span>
                  )}
                </div>
                <p>{lesson.lesson}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
