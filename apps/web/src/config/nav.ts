import {
  History,
  LayoutDashboard,
  LineChart,
  ListOrdered,
  Microscope,
  Sparkles,
  Star,
  type LucideIcon,
} from 'lucide-react'

export type NavItem = {
  to: string
  label: string
  mobileLabel: string
  icon: LucideIcon
  cta?: boolean
  badge?: 'queue'
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: '工作台', mobileLabel: '工作台', icon: LayoutDashboard },
  { to: '/analyze', label: '发起分析', mobileLabel: '分析', icon: Sparkles, cta: true },
  { to: '/research/agent', label: '研究台', mobileLabel: '研究', icon: Microscope },
  { to: '/watchlist', label: '自选股', mobileLabel: '自选', icon: Star },
  { to: '/queue', label: '任务队列', mobileLabel: '队列', icon: ListOrdered, badge: 'queue' },
  { to: '/backtests', label: '回测', mobileLabel: '回测', icon: LineChart },
  { to: '/history', label: '历史', mobileLabel: '历史', icon: History },
]

export const MOBILE_NAV_ITEMS: NavItem[] = NAV_ITEMS.filter((item) =>
  ['/', '/analyze', '/watchlist', '/queue', '/history'].includes(item.to),
)

export function isNavActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}
