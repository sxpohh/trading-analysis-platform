import type { AnalysisPreset } from '@/types/api'

const STORAGE_KEY = 'analysis-preset'

export function getStoredPreset(): AnalysisPreset {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'quick' || v === 'standard' || v === 'deep') return v
  } catch {
    /* ignore */
  }
  return 'standard'
}

export function storePreset(preset: AnalysisPreset) {
  try {
    localStorage.setItem(STORAGE_KEY, preset)
  } catch {
    /* ignore */
  }
}
