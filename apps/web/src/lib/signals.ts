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
  if (s === 'buy') return 'border-l-[#1ed760]'
  if (s === 'sell') return 'border-l-[#f3727f]'
  return 'border-l-[#4d4d4d]'
}

export function diffHighlightClass(active?: boolean): string {
  return active ? 'rounded-md bg-[#1ed760]/10 ring-1 ring-[#1ed760]/40' : ''
}
