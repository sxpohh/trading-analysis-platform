/** Route helpers for analysis jobs by status. */

export function jobHref(job: { id: string; status: string }): string {
  if (job.status === 'completed') return `/report/${job.id}`
  return `/run/${job.id}`
}

export function analyzeRetryHref(ticker: string, date?: string): string {
  const params = new URLSearchParams({ ticker })
  if (date) params.set('date', date)
  return `/analyze?${params.toString()}`
}
