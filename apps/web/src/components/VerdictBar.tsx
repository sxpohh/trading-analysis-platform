import { useState } from 'react'
import type { UserVerdict } from '@/types/api'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { cn } from '@/lib/utils'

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
    <Card size="sm" className="border-border/60">
      <CardHeader>
        <CardTitle className="text-sm">你的判断</CardTitle>
        <CardDescription>记录你是否采纳本报告，便于日后复盘（仅存本地）。</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup value={selected} onValueChange={setSelected} className="grid grid-cols-3 gap-2">
          {OPTIONS.map((o) => (
            <label
              key={o.id}
              htmlFor={`verdict-${o.id}`}
              className={cn(
                'flex cursor-pointer items-center justify-center rounded-lg px-3 py-2 text-sm transition-colors',
                selected === o.id
                  ? 'bg-[#282828] font-bold text-white ring-1 ring-[#7c7c7c]'
                  : 'bg-[#181818] shadow-[0_8px_8px_rgba(0,0,0,0.3)] hover:bg-[#282828]',
              )}
            >
              <RadioGroupItem value={o.id} id={`verdict-${o.id}`} className="sr-only" />
              {o.label}
            </label>
          ))}
        </RadioGroup>

        <div className="space-y-2">
          <Label htmlFor="verdict-note">备注（可选）</Label>
          <Input
            id="verdict-note"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如：等回调到 XX 再考虑"
          />
        </div>

        <Button disabled={!selected || saving} onClick={handleSave} className="w-full">
          {saving ? '保存中…' : '保存裁决'}
        </Button>

        {msg && <p className="text-xs text-muted-foreground">{msg}</p>}
      </CardContent>
    </Card>
  )
}
