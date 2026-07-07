import { useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '@/components/AppSidebar'
import { MobileNav } from '@/components/MobileNav'
import { OnboardingGuide } from '@/components/OnboardingGuide'
import { ThemeToggle } from '@/components/ThemeToggle'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useRouteTransition } from '@/hooks/useGsapReveal'
import { cn } from '@/lib/utils'

const PAGE_TITLES: Record<string, string> = {
  '/': '投研工作台',
  '/analyze': '发起分析',
  '/watchlist': '自选股',
  '/queue': '任务队列',
  '/backtests': '回测',
  '/history': '历史记录',
}

function pageTitle(pathname: string): string {
  if (pathname.startsWith('/report/')) return '研究报告'
  if (pathname.startsWith('/run/')) return '分析进行中'
  return PAGE_TITLES[pathname] ?? 'TradingAgents'
}

function mainMaxWidth(pathname: string): string {
  if (pathname.startsWith('/report/') || pathname.startsWith('/run/')) {
    return 'max-w-3xl'
  }
  if (pathname.includes('compare') || pathname.startsWith('/backtests')) {
    return 'max-w-7xl'
  }
  return 'max-w-6xl'
}

export function AppLayout() {
  const location = useLocation()
  const mainRef = useRouteTransition(location.pathname)
  const title = useMemo(() => pageTitle(location.pathname), [location.pathname])
  const maxWidth = useMemo(() => mainMaxWidth(location.pathname), [location.pathname])

  return (
    <TooltipProvider>
      <SidebarProvider defaultOpen>
        <div className="flex min-h-svh w-full bg-background">
          <AppSidebar />
          <SidebarInset className="bg-background">
            <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 bg-background px-4 md:px-6">
              <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
              <h1 className="truncate text-sm font-bold text-foreground">{title}</h1>
              <div className="ml-auto">
                <ThemeToggle />
              </div>
            </header>

            <main
              ref={mainRef}
              className={cn(
                'mx-auto w-full flex-1 px-4 pb-20 md:px-6 md:pb-10',
                maxWidth,
              )}
            >
              <Outlet />
            </main>
          </SidebarInset>

          <MobileNav />
          <OnboardingGuide />
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
