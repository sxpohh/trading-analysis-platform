/** Translate technical errors to actionable Chinese messages. */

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
    pattern: /行情|market|TICKER/i,
    message: '无法获取行情数据。请确认股票代码后缀正确（如 000021.SZ）',
  },
  {
    pattern: /SSE|连接中断/i,
    message: '实时连接中断。可从「队列」或「历史」继续查看任务进度',
  },
]

export function humanizeError(raw: string): string {
  for (const rule of RULES) {
    if (rule.pattern.test(raw)) return rule.message
  }
  return raw
}
