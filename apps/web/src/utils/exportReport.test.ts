import { describe, expect, it } from 'vitest'
import { buildExportBasename, buildExportJson } from './exportReport'

describe('exportReport', () => {
  it('buildExportBasename sanitizes ticker', () => {
    expect(buildExportBasename('000021.SZ', '2026-07-07', 'abcd1234-uuid')).toBe(
      '000021.SZ_2026-07-07_abcd1234',
    )
  })

  it('buildExportJson includes report payload', () => {
    const json = buildExportJson('job-1', 'AAPL', { status: 'completed' }, null)
    const parsed = JSON.parse(json)
    expect(parsed.job_id).toBe('job-1')
    expect(parsed.ticker).toBe('AAPL')
    expect(parsed.report.status).toBe('completed')
    expect(parsed.exported_at).toBeTruthy()
  })
})
