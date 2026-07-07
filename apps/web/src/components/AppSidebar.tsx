import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  History,
  LayoutDashboard,
  LineChart,
  ListOrdered,
  Sparkles,
  Star,
} from 'lucide-react'
import { checkApiHealth, fetchQueue } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

const NAV = [
  { to: '/', label: '工作台', icon: LayoutDashboard },
  { to: '/analyze', label: '发起分析', icon: Sparkles, cta: true },
  { to: '/watchlist', label: '自选股', icon: Star },
  { to: '/queue', label: '任务队列', icon: ListOrdered, badge: 'queue' as const },
  { to: '/backtests', label: '回测', icon: LineChart },
  { to: '/history', label: '历史', icon: History },
]

function isActive(pathname: string, to: string): boolean {
  if (to === '/') return pathname === '/'
  return pathname === to || pathname.startsWith(`${to}/`)
}

export function AppSidebar() {
  const location = useLocation()
  const [apiReady, setApiReady] = useState<boolean | null>(null)
  const [queueActive, setQueueActive] = useState(0)

  useEffect(() => {
    checkApiHealth().then(setApiReady)
  }, [])

  useEffect(() => {
    const poll = () =>
      fetchQueue()
        .then((res) => setQueueActive(res.stats.total_active))
        .catch(() => setQueueActive(0))
    poll()
    const timer = setInterval(poll, 8000)
    return () => clearInterval(timer)
  }, [])

  return (
    <Sidebar collapsible="icon" variant="inset">
      <SidebarHeader className="border-b border-sidebar-border/60">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link to="/" />}
              className="data-active:bg-transparent"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">TradingAgents</span>
                <span className="truncate text-xs text-muted-foreground">Research Desk</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map((item) => {
                const active = isActive(location.pathname, item.to)
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      variant={item.cta ? 'outline' : 'default'}
                      render={<Link to={item.to} />}
                      className={cn(item.cta && 'border-primary/30 bg-primary/5 font-medium')}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge === 'queue' && queueActive > 0 && (
                      <SidebarMenuBadge>{queueActive}</SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border/60">
        <div className="flex flex-col gap-2 px-2 py-1 group-data-[collapsible=icon]:items-center">
          <Badge
            variant="outline"
            className={cn(
              'w-fit justify-center font-normal',
              apiReady === true && 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400',
              apiReady === false && 'border-destructive/40 text-destructive',
            )}
          >
            {apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
          </Badge>
          <p className="text-[0.65rem] leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden">
            仅供研究，不构成投资建议
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
