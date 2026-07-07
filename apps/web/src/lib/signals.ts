import type { Badge } from '@/components/ui/badge'
import type { ComponentProps } from 'react'

export type SignalBadgeVariant = NonNullable<ComponentProps<typeof Badge>['variant']>

export function signalVariant(signal: string | null | undefined): SignalBadgeVariant {
  const s = (signal ?? 'hold').toLowerCase()
  if (s === 'buy') return 'outline'
  if (s === 'sell') return 'destructive'
  return 'secondary'
}

/** Inset shadow accent — no raw borders (Spotify depth spec). */
export function signalAccentClass(signal: string | null | undefined): string {
  const s = (signal ?? 'hold').toLowerCase()
  if (s === 'buy') return 'shadow-[var(--signal-accent-buy)]'
  if (s === 'sell') return 'shadow-[var(--signal-accent-sell)]'
  return 'shadow-[var(--signal-accent-hold)]'
}

export function diffHighlightClass(active?: boolean): string {
  return active ? 'rounded-full bg-popover shadow-[0_8px_16px_rgba(0,0,0,0.4)]' : ''
}
