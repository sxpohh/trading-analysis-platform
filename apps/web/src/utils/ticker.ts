/** Client-side ticker normalization hints (server is authoritative). */
export function suggestTickerSuffix(raw: string): string {
  const value = raw.trim().toUpperCase()
  if (/^\d{6}$/.test(value)) {
    return value.startsWith('6') || value.startsWith('5') || value.startsWith('9')
      ? `${value}.SS`
      : `${value}.SZ`
  }
  if (/^\d{4,5}$/.test(value)) {
    return `${value.padStart(4, '0')}.HK`
  }
  return value
}

export function isValidTickerInput(raw: string): boolean {
  const v = raw.trim()
  if (!v) return false
  if (/^\d{6}$/.test(v)) return true
  if (/^[A-Z0-9.-]+$/i.test(v)) return true
  return false
}
