const STORAGE_KEY = 'trading-agents-ethics-v1'

export function hasAcknowledgedEthics(): boolean {
  if (typeof window === 'undefined') return true
  try {
    return window.localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return true
  }
}

export function acknowledgeEthics(): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    /* ignore */
  }
}

export function needsEthicsDisclaimer(apiMode?: string | null): boolean {
  return apiMode === 'live' && !hasAcknowledgedEthics()
}
