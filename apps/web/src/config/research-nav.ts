import {
  BarChart3,
  Bot,
  CalendarClock,
  FlaskConical,
  GitCompare,
  Grid3x3,
  History,
  Users,
  type LucideIcon,
} from 'lucide-react'

export type ResearchNavItem = {
  to: string
  label: string
  icon: LucideIcon
  phase: 1 | 2 | 3 | 4
}

export const RESEARCH_NAV_ITEMS: ResearchNavItem[] = [
  { to: '/research/agent', label: '对话', icon: Bot, phase: 1 },
  { to: '/research/swarm', label: '联队', icon: Users, phase: 1 },
  { to: '/research/alpha', label: '因子库', icon: FlaskConical, phase: 1 },
  { to: '/research/runs', label: '运行记录', icon: History, phase: 1 },
  { to: '/research/compare', label: '对比', icon: GitCompare, phase: 1 },
  { to: '/research/correlation', label: '相关性', icon: Grid3x3, phase: 1 },
  { to: '/research/shadow', label: '交易复盘', icon: BarChart3, phase: 1 },
  { to: '/research/scheduled', label: '定时任务', icon: CalendarClock, phase: 1 },
]

export function isResearchNavActive(pathname: string, to: string): boolean {
  if (to === '/research/runs') {
    return pathname === to || pathname.startsWith('/research/runs/')
  }
  if (to === '/research/alpha') {
    return pathname === to || pathname.startsWith('/research/alpha/')
  }
  return pathname === to
}
