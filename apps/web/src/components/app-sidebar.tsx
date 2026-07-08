import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { checkApiHealth, fetchQueue } from '@/api/client'
import { AuthSidebarFooter } from '@/components/AuthSidebarFooter'
import { SearchForm } from '@/components/search-form'
import { VersionSwitcher } from '@/components/version-switcher'
import { Badge } from '@/components/ui/badge'
import { isNavActive, NAV_ITEMS } from '@/config/nav'
import { useIntervalWhenVisible } from '@/hooks/useIntervalWhenVisible'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { cn } from '@/lib/utils'

const NAV_GROUPS: { label: string; paths: string[] }[] = [
  { label: '工作台', paths: ['/'] },
  { label: '研究', paths: ['/analyze', '/research/agent', '/queue', '/history', '/backtests'] },
  { label: '自选', paths: ['/watchlist'] },
]

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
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
    <Sidebar collapsible="icon" className="border-none bg-sidebar" {...props}>
      <SidebarHeader>
        <VersionSwitcher />
        <SearchForm />
      </SidebarHeader>

      <SidebarContent>
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => group.paths.includes(item.to))
          if (items.length === 0) return null
          return (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {items.map((item) => {
                    const active = isNavActive(location.pathname, item.to)
                    return (
                      <SidebarMenuItem key={item.to}>
                        <SidebarMenuButton
                          isActive={active}
                          tooltip={item.label}
                          render={<Link to={item.to} />}
                          className={cn(
                            item.cta && 'rounded-full font-bold',
                            'data-active:bg-primary data-active:font-bold data-active:text-primary-foreground hover:data-active:bg-[var(--spotify-green-hover)]',
                          )}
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
          )
        })}
      </SidebarContent>

      <SidebarFooter className="space-y-3 px-2 pb-4">
        <AuthSidebarFooter />
        <Badge
          variant={apiReady === false ? 'destructive' : apiReady === true ? 'outline' : 'secondary'}
          className="w-full justify-center font-bold capitalize"
        >
          {apiReady === false ? 'API 离线' : apiReady === true ? '服务在线' : '连接中'}
        </Badge>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  )
}
