/** Shared run-page title for AppLayout breadcrumb (U-003). */

import type { RunDisplayStatus } from '@/components/AgentProgress'

let runPageTitle = '分析任务'

const TITLE_MAP: Record<RunDisplayStatus, string> = {
  connecting: '分析连接中',
  queued: '分析排队中',
  running: '分析进行中',
  done: '分析已完成',
  error: '分析失败',
}

export function setRunPageTitle(status: RunDisplayStatus) {
  runPageTitle = TITLE_MAP[status] ?? '分析任务'
}

export function getRunPageTitle() {
  return runPageTitle
}

export function resetRunPageTitle() {
  runPageTitle = '分析任务'
}
