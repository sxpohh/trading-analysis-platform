import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Sparkles } from 'lucide-react'
import { checkApiHealth, fetchQueue } from '@/api/client'
import { Badge } from '@/components/ui/badge'
import { isNavActive, NAV_ITEMS } from '@/config/nav'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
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

export function AppSidebar() {
  const location = useLocation()
  const [apiReady, setApiReady] = useState<boolean | null>(null)
  const [queueActive, setQueueActive] = useState(0)

  useEffect(() => {
    checkApiHealth().then(setApiReady)
  }, [])

  useIntervalWhenVisible(() => {
    fetchQueue()
      .then((res) => setQueueActive(res.stats.total_active))
      .catch(() => setQueueActive(0))
  }, 8000)

  return (
    <Sidebar collapsible="icon" className="border-none bg-sidebar">
      <SidebarHeader className="px-3 py-4">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              render={<Link to="/" />}
              className="rounded-full hover:bg-transparent data-active:bg-transparent"
            >
              <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                <Sparkles className="size-4" />
              </div>
              <div className="grid flex-1 text-left leading-tight">
                <span className="truncate text-sm font-bold text-white">TradingAgents</span>
                <span className="truncate text-xs font-normal text-muted-foreground">Research Desk</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isNavActive(location.pathname, item.to)
                return (
                  <SidebarMenuItem key={item.to}>
                    <SidebarMenuButton
                      isActive={active}
                      tooltip={item.label}
                      render={<Link to={item.to} />}
                      className={cn(
                        'rounded-full text-sm transition-colors',
                        item.cta
                          ? cn(
                              'mx-1 my-2 bg-primary font-bold text-primary-foreground hover:bg-[var(--spotify-green-hover)] hover:text-primary-foreground',
                              active && 'shadow-[0_8px_16px_rgba(0,0,0,0.4)]',
                            )
                          : active
                            ? 'bg-secondary font-bold text-white'
                            : 'font-normal text-muted-foreground hover:bg-secondary hover:text-white',
                      )}
                    >
                      <item.icon className={cn(item.cta ? 'text-primary-foreground' : active && 'text-white')} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                    {item.badge === 'queue' && queueActive > 0 && (
                      <SidebarMenuBadge className="bg-popover font-bold text-white">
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
            variant={
              apiReady === false ? 'destructive' : apiReady === true ? 'outline' : 'secondary'
            }
            className="w-fit justify-center font-bold capitalize"
          >
            {apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
          </Badge>
          <p className="text-[0.625rem] leading-snug text-muted-foreground group-data-[collapsible=icon]:hidden">
            仅供研究，不构成投资建议
          </p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
