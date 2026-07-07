import type { Badge } from '@/components/ui/badge'
import type { ComponentProps } from 'react'

export type SignalBadgeVariant = NonNullable<ComponentProps<typeof Badge>['variant']>

export function signalVariant(signal: string | null | undefined): SignalBadgeVariant {
  const s = (signal ?? 'hold').toLowerCase()
  if (s === 'buy') return 'default'
  if (s === 'sell') return 'destructive'
  return 'secondary'
}

export function signalAccentClass(signal: string | null | undefined): string {
  const s = (signal ?? 'hold').toLowerCase()
  if (s === 'buy') return 'border-l-emerald-500'
  if (s === 'sell') return 'border-l-destructive'
  return 'border-l-muted-foreground'
}

export function diffHighlightClass(active?: boolean): string {
  return active ? 'rounded-md bg-primary/5 ring-2 ring-primary/30' : ''
}
