import { describe, expect, it } from 'vitest'
import { humanizeError } from './errors'

describe('humanizeError', () => {
  it('maps structured error codes', () => {
    expect(humanizeError('[ERR_LLM_AUTH] bad key')).toContain('API Key')
  })

  it('hides raw python tracebacks', () => {
    expect(humanizeError("name 'foo' is not defined")).toContain('分析引擎内部异常')
  })
})
