import { useState } from 'react'
import type { UserVerdict } from '../types/api'

const OPTIONS = [
  { id: 'adopt', label: '采纳' },
  { id: 'doubt', label: '存疑' },
  { id: 'ignore', label: '忽略' },
] as const

type VerdictBarProps = {
  initial?: UserVerdict | null
  onSave: (verdict: string, note: string) => Promise<void>
}

export function VerdictBar({ initial, onSave }: VerdictBarProps) {
  const [selected, setSelected] = useState(initial?.verdict ?? '')
  const [note, setNote] = useState(initial?.note ?? '')
  const [msg, setMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    if (!selected) return
    setSaving(true)
    setMsg(null)
    try {
      await onSave(selected, note.trim())
      setMsg('已保存你的裁决')
    } catch (err) {
      setMsg(err instanceof Error ? err.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="verdict-bar" aria-label="你的裁决">
      <h3 className="section-title">你的判断</h3>
      <p className="verdict-hint">记录你是否采纳本报告，便于日后复盘（仅存本地）。</p>
      <div className="verdict-options">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            className={`verdict-btn${selected === o.id ? ' active' : ''}`}
            onClick={() => setSelected(o.id)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <label className="field">
        <span>备注（可选）</span>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="例如：等回调到 XX 再考虑"
        />
      </label>
      <button
        type="button"
        className="btn-primary"
        disabled={!selected || saving}
        onClick={handleSave}
      >
        {saving ? '保存中…' : '保存裁决'}
      </button>
      {msg && <p className="subtitle-sm">{msg}</p>}
    </section>
  )
}
