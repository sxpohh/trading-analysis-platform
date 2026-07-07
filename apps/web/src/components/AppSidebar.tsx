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
    <Sidebar collapsible="icon" className="border-none bg-black max-md:hidden">
      <SidebarHeader className="px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link to="/" />}
              className="hover:bg-transparent data-active:bg-transparent"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-[#1f1f1f] text-white">
                <Sparkles className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-bold text-white">TradingAgents</span>
                <span className="truncate text-xs font-normal text-[#b3b3b3]">Research Desk</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {NAV.map((item) => {
                const active = isActive(location.pathname, item.to)
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      render={<Link to={item.to} />}
                      className={cn(
                        'rounded-md text-sm transition-colors',
                        item.cta
                          ? cn(
                              'mx-1 my-2 rounded-full bg-primary font-bold text-primary-foreground hover:bg-[#1db954] hover:text-primary-foreground',
                              active && 'ring-2 ring-white/20',
                            )
                          : active
                            ? 'bg-[#1f1f1f] font-bold text-white'
                            : 'font-normal text-[#b3b3b3] hover:bg-[#1f1f1f] hover:text-white',
                      )}
                    >
                      <item.icon className={cn(item.cta ? 'text-primary-foreground' : active && 'text-white')} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge === 'queue' && queueActive > 0 && (
                      <SidebarMenuBadge className="bg-[#282828] font-bold text-white">
                        {queueActive}
                      </SidebarMenuBadge>
                    )}
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="px-3 pb-4">
        <div className="flex flex-col gap-2 group-data-[collapsible=icon]:items-center">
          <Badge
            variant={apiReady === false ? 'destructive' : apiReady === true ? 'default' : 'secondary'}
            className="w-fit justify-center font-semibold capitalize"
          >
            {apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
          </Badge>
          <p className="text-[0.625rem] leading-snug text-[#b3b3b3] group-data-[collapsible=icon]:hidden">
            仅供研究，不构成投资建议
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
