/** Translate technical errors to actionable Chinese messages. */

const ERROR_CODES: Record<string, string> = {
  ERR_LLM_AUTH:
    'LLM API Key 无效。请检查 apps/api/.env 中的 DEEPSEEK_API_KEY 并重启 API',
  ERR_TIMEOUT: '分析超时，请稍后重试或切换快速预设',
  ERR_RATE_LIMIT: 'LLM 请求频率受限，请等待几分钟后重试',
  ERR_ANALYSIS: '分析过程出错，请查看事件日志或重新发起分析',
}

const RULES: { pattern: RegExp; message: string }[] = [
  {
    pattern: /502|503|Bad Gateway/i,
    message: '后端 API 未启动或代理失败。请在 apps/api 运行 uvicorn main:app --port 8001',
  },
  {
    pattern: /8001|ECONNREFUSED|API 未/i,
    message: '后端 API 未启动。请在 apps/api 运行 uvicorn main:app --port 8001',
  },
  {
    pattern: /401|api key|Authentication/i,
    message: 'LLM API Key 无效。请检查 apps/api/.env 中的 DEEPSEEK_API_KEY 并重启 API',
  },
  {
    pattern: /403|无权限|Forbidden/i,
    message: '无权访问该任务，请检查 API Key 配置',
  },
  {
    pattern: /404|not found|找不到/i,
    message: '找不到该分析任务，可能已被清理或 ID 无效',
  },
  {
    pattern: /SSE|连接中断/i,
    message: '实时连接中断。可从「队列」或「历史」继续查看任务进度',
  },
  {
    pattern: /报告尚未生成/i,
    message: '分析已完成但报告尚未生成，请重新发起分析',
  },
]

const INTERNAL_ERROR = /is not defined|NameError|Traceback|AttributeError|TypeError/i

export function humanizeError(raw: string): string {
  const codeMatch = raw.match(/^\[([A-Z_]+)\]\s*(.*)$/s)
  if (codeMatch) {
    const [, code, rest] = codeMatch
    if (ERROR_CODES[code]) {
      return rest.trim() && rest.trim() !== ERROR_CODES[code]
        ? `${ERROR_CODES[code]}（${rest.trim()}）`
        : ERROR_CODES[code]
    }
  }
  if (INTERNAL_ERROR.test(raw) && !RULES.some((r) => r.pattern.test(raw))) {
    return '分析引擎内部异常，请重新发起分析。若持续失败请检查 API 配置并重启后端'
  }
  for (const rule of RULES) {
    if (rule.pattern.test(raw)) return rule.message
  }
  return raw
}
