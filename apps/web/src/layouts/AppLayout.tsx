import { lazy, Suspense, useMemo } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AppSidebar } from '@/components/AppSidebar'
import { OnboardingGuide } from '@/components/OnboardingGuide'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Separator } from '@/components/ui/separator'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useRouteTransition } from '@/hooks/useGsapReveal'
import { cn } from '@/lib/utils'

const AmbientScene = lazy(() =>
  import('@/components/AmbientScene').then((m) => ({ default: m.AmbientScene })),
)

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
        <div className="relative min-h-svh">
          <Suspense fallback={null}>
            <AmbientScene />
          </Suspense>

          <div className="relative z-[1] flex min-h-svh w-full">
            <AppSidebar />
            <SidebarInset className="bg-background/80 backdrop-blur-sm">
              <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur-md">
                <SidebarTrigger className="-ml-1" />
                <Separator orientation="vertical" className="mr-1 h-4" />
                <h1 className="truncate text-sm font-medium">{title}</h1>
                <div className="ml-auto">
                  <ThemeToggle />
                </div>
              </header>

              <main
                ref={mainRef}
                className={cn('mx-auto w-full flex-1 px-4 py-6 md:px-8 md:py-8', maxWidth)}
              >
                <Outlet />
              </main>
            </SidebarInset>
          </div>

          <OnboardingGuide />
        </div>
      </SidebarProvider>
    </TooltipProvider>
  )
}
